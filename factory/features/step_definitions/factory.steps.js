import { Given, When, Then, After } from '@cucumber/cucumber';
import { mkdtemp, copyFile, symlink, rm, writeFile, mkdir, chmod, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

Given('a copy of the factory', async function () {
  this.workspace = await mkdtemp(join(tmpdir(), 'factory-test-'));
  this.factory = join(this.workspace, 'cli.js');

  await copyFile(resolve('cli.js'), this.factory);
  await symlink(resolve('node_modules'), join(this.workspace, 'node_modules'));
  const git = spawnSync('git', ['init', '--quiet'], { cwd: this.workspace });
  assert.equal(git.status, 0);
  for (const [key, value] of [['user.name', 'Factory Test'], ['user.email', 'factory@example.test']]) {
    assert.equal(spawnSync('git', ['config', key, value], { cwd: this.workspace }).status, 0);
  }
});

Given('a new target', function () {
  this.target = join(this.workspace, 'target');
});

Given('a seed describing a game of Tetris', async function () {
  this.seed = join(this.workspace, 'seed.md');
  await writeFile(this.seed, '# Tetris\nBuild Tetris in the terminal.\n');
});

Given('the planner plans the tasks alpha and beta', async function () {
  this.agentBin = join(this.workspace, 'bin');
  this.calls = join(this.workspace, 'calls.jsonl');
  await mkdir(this.agentBin);
  await writeFile(this.calls, '');
  await copyFile(resolve('features/step_definitions/support/fake-agent.cjs'), join(this.agentBin, 'pi'));
  await chmod(join(this.agentBin, 'pi'), 0o755);
  this.chosenAgent = join(this.agentBin, 'chosen-agent');
  await copyFile(join(this.agentBin, 'pi'), this.chosenAgent);
  await chmod(this.chosenAgent, 0o755);
  this.agentArgs = ['--agent', this.chosenAgent];
});

Given('no harness is chosen', function () {
  this.agentArgs = [];
});

export function runFactory(all = false) {
  this.beforeCount = spawnSync('git', ['rev-list', '--all', '--count'], {
    cwd: this.workspace, encoding: 'utf8',
  }).stdout.trim();
  this.result = spawnSync(process.execPath, [
    this.factory,
    ...(this.omitSeed ? [] : ['--seed', this.seedArgument ?? this.seed]),
    ...(this.omitTarget ? [] : ['--target', this.targetArgument ?? this.target]),
    ...(this.agentArgs ?? []),
    ...(all ? ['--all'] : []),
    ...(this.attempts ? ['--attempts', String(this.attempts)] : []),
    ...(this.lens ? ['--lens', this.lens] : []),
  ], {
    cwd: this.workspace,
    encoding: 'utf8',
    timeout: 5000,
    env: {
      ...process.env,
      PATH: this.agentBin + ':' + process.env.PATH,
      FACTORY_TEST_CALLS: this.calls,
      FACTORY_TEST_VALIDATOR: this.validatorMode ?? 'always',
      FACTORY_TEST_VALIDATOR_PROSE: this.validatorProse ? '1' : '',
      FACTORY_TEST_VALIDATOR_PREAMBLE: this.validatorPreamble ?? '',
      GIT_AUTHOR_NAME: 'Factory Test', GIT_AUTHOR_EMAIL: 'factory@example.test',
      GIT_COMMITTER_NAME: 'Factory Test', GIT_COMMITTER_EMAIL: 'factory@example.test',
      ...(this.prosePlan ? { FACTORY_TEST_PROSE_PLAN: '1' } : {}),
      ...(this.productFile ? { FACTORY_TEST_PRODUCT: this.productFile } : {}),
      ...(this.proseOnly ? { FACTORY_TEST_PROSE_ONLY: '1' } : {}),
      ...(this.preamble ? { FACTORY_TEST_PREAMBLE: this.preamble } : {}),
    },
  });
  assert.ifError(this.result.error);
}

When('the factory runs one pass', function () {
  runFactory.call(this);
});

When('the factory runs to completion', function () {
  runFactory.call(this, true);
});

Then('pi has been called', async function () {
  const calls = await readFile(this.calls, 'utf8');
  assert.ok(calls.trim().split('\n').filter(Boolean).some(line =>
    JSON.parse(line).executable === join(this.agentBin, 'pi')),
  'Expected the factory to call pi; no pi calls were recorded');
});

Then('the chosen agent has been called', async function () {
  const calls = await readFile(this.calls, 'utf8');
  assert.ok(calls.trim().split('\n').filter(Boolean).some(line =>
    JSON.parse(line).executable === this.chosenAgent),
  'Expected a call to the chosen agent');
});

Then('pi has not been called', async function () {
  const calls = await readFile(this.calls, 'utf8');
  assert.ok(calls.trim().split('\n').filter(Boolean).every(line =>
    JSON.parse(line).executable !== join(this.agentBin, 'pi')));
});

Given('the agent cannot be run', function () {
  this.agentArgs = ['--agent', join(this.agentBin, 'missing-agent')];
});

Given('no plan', async function () {
  await rm(join(this.target, '.factory', 'plan.md'), { force: true });
});

Then('it reports that it could not run the agent', function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stdout + this.result.stderr, /could not run the agent/i);
});

Then('there is no plan', async function () {
  await assert.rejects(readFile(join(this.target, '.factory', 'plan.md')), { code: 'ENOENT' });
});

Then('there are no new commits', function () {
  const commits = spawnSync('git', ['rev-list', '--all', '--count'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(commits.status, 0);
  assert.equal(commits.stdout.trim(), this.beforeCount);
});

Given('a plan with three tasks, none of them done', async function () {
  await mkdir(join(this.target, '.factory'), { recursive: true });
  await writeFile(join(this.target, '.factory', 'plan.md'), '- [ ] alpha\n- [ ] beta\n- [ ] gamma\n');
});

Given('the agent writes a file called SENTINEL', function () {
  this.productFile = 'SENTINEL';
});

Then('the plan has the tasks {string} and {string}, and no others', async function (first, second) {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  assert.deepEqual([...plan.matchAll(/^- \[[ x]\] (.+)$/gm)].map(match => match[1]), [first, second]);
});

Then('there is one new work commit', function () {
  const commits = spawnSync('git', ['log', '--format=%H', '--', 'target', ':!target/.factory'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(commits.status, 0, commits.stderr);
  assert.equal(commits.stdout.trim().split('\n').filter(Boolean).length, 1);
});

Then('its only product file is SENTINEL', function () {
  const workCommit = spawnSync('git', ['log', '-1', '--format=%H', '--', 'target', ':!target/.factory'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(workCommit.status, 0, workCommit.stderr);
  const files = spawnSync('git', ['show', '--format=', '--name-only', workCommit.stdout.trim()], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(files.status, 0, files.stderr);
  assert.deepEqual(files.stdout.trim().split('\n').filter(file =>
    file && !file.startsWith('target/.factory/')), ['target/SENTINEL']);
});

Then('the agent was pointed at the plan and at the seed', async function () {
  const calls = (await readFile(this.calls, 'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cwd, this.target);
  const prompt = calls[0].args.join(' ');
  assert.ok(prompt.includes(this.seed));
  assert.ok(prompt.includes(join(this.target, '.factory', 'plan.md')));
});

Then('the agent was asked for a result with the field {string}', async function (field) {
  const calls = (await readFile(this.calls, 'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(calls.length, 1);
  const prompt = calls[0].args.join(' ');
  assert.match(prompt, /JSON/);
  assert.ok(prompt.includes(`"${field}"`));
});

Given('a plan whose first task is done', async function () {
  await mkdir(join(this.target, '.factory'), { recursive: true });
  await writeFile(join(this.target, '.factory', 'plan.md'), '- [x] alpha\n- [ ] beta\n- [ ] gamma\n');
});

Given('a plan in which every task is done', async function () {
  await mkdir(join(this.target, '.factory'), { recursive: true });
  await writeFile(join(this.target, '.factory', 'plan.md'), '- [x] alpha\n- [x] beta\n');
  for (const args of [['add', '--', 'target'], ['commit', '-qm', 'Existing completed plan', '--', 'target']]) {
    const result = spawnSync('git', args, { cwd: this.workspace, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }
});

Given('the agent says {string} before its result', function (text) {
  this.preamble = text;
});

Given('the agent answers in prose, with no result', function () {
  this.proseOnly = true;
});

Then('the agent has been called once', async function () {
  const calls = (await readFile(this.calls, 'utf8')).trim().split('\n').filter(Boolean);
  assert.equal(calls.length, 1);
});

Then('the factory has stopped', function () {
  assert.ifError(this.result.error);
  assert.equal(this.result.signal, null);
  assert.equal(this.result.status, this.proseOnly || this.validatorProse || this.validatorMode === 'never' ? 1 : 0, this.result.stderr);
});

Then("it reports that it could not read the agent's result", function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stdout + this.result.stderr, /could not read the agent's result/i);
});

Then('the plan shows the first task as done', async function () {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  assert.match(plan, /^- \[x\] alpha$/m);
});

Then('the plan shows the other two as not done', async function () {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  assert.match(plan, /^- \[ \] beta$/m);
  assert.match(plan, /^- \[ \] gamma$/m);
});

Then('the plan shows every task as done', async function () {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  const tasks = [...plan.matchAll(/^- \[([ x])\] (.+)$/gm)];
  assert.ok(tasks.length);
  assert.ok(tasks.every(task => task[1] === 'x'));
});

Then('there are three new work commits', function () {
  const commits = spawnSync('git', ['log', '--format=%H', '--', 'target', ':!target/.factory'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(commits.status, 0, commits.stderr);
  assert.equal(commits.stdout.trim().split('\n').filter(Boolean).length, 3);
});

Then('it contains the work for the first task', function () {
  const file = spawnSync('git', ['show', 'HEAD:target/alpha.txt'], { cwd: this.workspace, encoding: 'utf8' });
  assert.equal(file.status, 0, file.stderr);
  assert.equal(file.stdout, 'alpha\n');
});

Then('it contains the work for the second task', function () {
  const file = spawnSync('git', ['show', 'HEAD:target/beta.txt'], { cwd: this.workspace, encoding: 'utf8' });
  assert.equal(file.status, 0, file.stderr);
  assert.equal(file.stdout, 'beta\n');
});

Then('the committed plan matches the plan on disk', async function () {
  const committed = spawnSync('git', ['show', 'HEAD:target/.factory/plan.md'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(committed.status, 0, committed.stderr);
  assert.equal(committed.stdout, await readFile(join(this.target, '.factory', 'plan.md'), 'utf8'));
});

Then('the target has no uncommitted changes', function () {
  const status = spawnSync('git', ['status', '--porcelain', '--', 'target'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(status.status, 0, status.stderr);
  assert.equal(status.stdout, '');
});

After(async function () {
  if (this.standalone) await rm(this.standalone, { recursive: true, force: true });
  if (this.workspace) {
    await rm(this.workspace, { recursive: true, force: true });
  }
});
