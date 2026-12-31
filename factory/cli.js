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
    all: { type: 'boolean', default: false },
  },
});

if (!values.target) {
  console.error('A target is required');
  process.exit(1);
}
if (!values.seed || !existsSync(resolve(values.seed))) {
  console.error('No seed');
  process.exit(1);
}
const seed = resolve(values.seed);
const target = resolve(values.target);
const plan = join(target, '.factory', 'plan.md');
mkdirSync(target, { recursive: true });

const prompt = `Read the seed at ${seed}. Keep your plan at ${plan}.
If there is no plan, write a few tasks without implementing them.
Otherwise, implement the first unfinished task and mark it done.
End with a line of JSON containing "complete": true if no tasks remain,
or "complete": false otherwise.`;

while (true) {
  const result = spawnSync(values.agent, ['-p', prompt], {
    cwd: target,
    encoding: 'utf8',
  });
  if (result.error || result.status !== 0) {
    console.error(`Could not run the agent: ${values.agent}`);
    if (result.stderr) process.stderr.write(result.stderr);
    process.exit(1);
  }
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);

  let answer;
  for (const line of result.stdout.trim().split('\n').reverse()) {
    try {
      answer = JSON.parse(line);
      break;
    } catch {}
  }
  if (typeof answer?.complete !== 'boolean') {
    console.error("Could not read the agent's result");
    process.exit(1);
  }

  function git(args) {
    const command = spawnSync('git', args, { cwd: target, encoding: 'utf8' });
    if (command.status !== 0) throw new Error(command.stderr);
    return command.stdout;
  }

  const repository = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: target });
  if (repository.status !== 0) git(['init', '--quiet']);
  git(['add', '--', '.']);
  if (git(['diff', '--cached', '--name-only', '--', '.']).trim()) {
    git(['commit', '--only', '-m', 'Record factory pass', '--', '.']);
  }

  if (!values.all || answer.complete) break;
}
if (values.all) console.log('factory stopped');
