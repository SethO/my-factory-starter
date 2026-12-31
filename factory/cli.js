#!/usr/bin/env node
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    seed: { type: 'string' },
    target: { type: 'string' },
    agent: { type: 'string', default: 'pi' },
    doer: { type: 'string' },
    all: { type: 'boolean', default: false },
    attempts: { type: 'string', default: '3' },
    lens: { type: 'string', default: 'runtime correctness: launch the program and exercise basic controls; syntax checks alone are insufficient' },
  },
});
function stop(message) { console.error(message); process.exit(1); }
if (!values.target) stop('A target is required');
if (!values.seed || !existsSync(resolve(values.seed))) stop('No seed');
const attempts = Number(values.attempts);
if (!Number.isInteger(attempts) || attempts < 1) stop('Attempts must be a positive integer');
const seed = resolve(values.seed);
const target = resolve(values.target);
const plan = join(target, '.factory', 'plan.md');
mkdirSync(target, { recursive: true });

function git(args) {
  const command = spawnSync('git', args, { cwd: target, encoding: 'utf8' });
  if (command.status !== 0) throw new Error(command.stderr);
  return command.stdout;
}
function commit() {
  if (spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: target }).status !== 0) git(['init', '--quiet']);
  git(['add', '--', '.']);
  if (git(['diff', '--cached', '--name-only', '--', '.']).trim()) {
    git(['commit', '--only', '-m', 'Record factory pass', '--', '.']);
  }
}
function call(role, instructions) {
  const prompt = `You are the ${role}. Read the seed at ${seed}. The plan is at ${plan}.
${instructions}`;
  const harness = role === 'doer' ? values.doer ?? values.agent : values.agent;
  const result = spawnSync(harness, ['-p', prompt], { cwd: target, encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    if (result.stderr) process.stderr.write(result.stderr);
    stop(`Could not run the ${role}: ${harness}`);
  }
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  let answer;
  for (const line of result.stdout.trim().split('\n').reverse()) {
    try { answer = JSON.parse(line); break; } catch {}
  }
  if (role === 'planner' && typeof answer?.complete !== 'boolean'
    || role === 'validator' && (typeof answer?.satisfied !== 'boolean' || !Array.isArray(answer?.findings))) {
    stop(`Could not read the ${role}'s result`);
  }
  return answer;
}
const plannerResult = 'End with a line of JSON containing "complete": true if all tasks are done, or "complete": false otherwise.';
while (true) {
  const hadPlan = existsSync(plan);
  const status = call('planner', `If no plan exists, write a few tasks from the seed without implementing them.
Otherwise inspect whether any tasks remain. Do not write project code or mark unfinished work done.
${plannerResult}`);
  if (!hadPlan || status.complete) {
    commit();
    if (!values.all || status.complete) break;
    continue;
  }

  // Compare this pass with its starting point, including new, untracked files.
  const repository = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: target });
  if (repository.status !== 0) git(['init', '--quiet']);
  const hasHead = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: target }).status === 0;
  const base = hasHead ? git(['rev-parse', 'HEAD']).trim() : git(['hash-object', '-t', 'tree', '/dev/null']).trim();
  let findings = [];
  let accepted = false;
  for (let attempt = 0; attempt < attempts; attempt++) {
    call('doer', `Implement the first unfinished task in the plan, or repair its current attempt.
Do not mark the main task done and do not commit.
Record each finding as a subtask under that task, fix it, and mark that subtask done.
Findings from validation: ${JSON.stringify(findings)}
End with a line of JSON describing what you did.`);
    const changed = git(['diff', base, '--', '.']);
    const untracked = git(['ls-files', '--others', '--exclude-standard', '--', '.'])
      .trim().split('\n').filter(Boolean);
    // git diff --no-index includes untracked content without staging rejected work.
    const newFiles = untracked.map(file => {
      const result = spawnSync('git', ['diff', '--no-index', '--', '/dev/null', file], { cwd: target, encoding: 'utf8' });
      return result.stdout;
    }).join('\n');
    const verdict = call('validator', `Check only the current task's work shown below.
Lens: ${values.lens}
Run checks appropriate to this task and lens. Report findings; change neither the plan nor the work. Do not commit.
End with a line of JSON containing "satisfied": true or false and "findings": an array of findings.
Current pass changes:
${changed}
${newFiles}`);
    if (verdict.satisfied) { accepted = true; break; }
    findings = verdict.findings;
  }
  if (!accepted) stop('The pass hit its limit');
  commit();
  const finished = call('planner', `Mark the task just committed done, preserving its recorded subtasks. Do not write project code.
${plannerResult}`);
  commit();
  if (!values.all || finished.complete) break;
}
if (values.all) console.log('factory stopped');
