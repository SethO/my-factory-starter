import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { join, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { runFactory } from './factory.steps.js';

function git(world, args, cwd = world.workspace) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

async function unrelated(world) {
  return {
    cli: await readFile(world.factory, 'utf8'),
    seed: await readFile(world.seed, 'utf8'),
    notes: await readFile(join(world.workspace, 'notes.txt'), 'utf8'),
    loose: await readFile(join(world.workspace, 'loose.txt'), 'utf8'),
    staged: git(world, ['diff', '--cached', '--', 'cli.js', 'seed.md', 'notes.txt', 'loose.txt']),
    unstaged: git(world, ['diff', '--', 'cli.js', 'seed.md', 'notes.txt', 'loose.txt']),
    status: git(world, ['status', '--porcelain', '--', 'cli.js', 'seed.md', 'notes.txt', 'loose.txt']),
  };
}

async function targetSnapshot(folder) {
  const files = {};
  async function walk(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      if (entry.name === '.git') continue;
      const name = join(path, entry.name);
      if (entry.isDirectory()) await walk(name);
      else files[relative(folder, name)] = await readFile(name, 'utf8');
    }
  }
  await walk(folder);
  return files;
}

Given('the factory has staged and unstaged changes', async function () {
  await writeFile(join(this.workspace, 'notes.txt'), 'original\n');
  git(this, ['add', '--', 'cli.js', 'seed.md', 'notes.txt']);
  git(this, ['commit', '-qm', 'Test baseline']);
  this.baseline = git(this, ['rev-parse', 'HEAD']).trim();
  await writeFile(join(this.workspace, 'notes.txt'), 'staged change\n');
  git(this, ['add', '--', 'notes.txt']);
  await writeFile(join(this.workspace, 'notes.txt'), 'unstaged change\n');
  await writeFile(join(this.workspace, 'loose.txt'), 'untracked\n');
  this.originalUnrelated = await unrelated(this);
  this.targetSnapshots = new Map();
});

Given('no target is chosen', function () { this.omitTarget = true; });
Given('the target folder does not exist', async function () {
  await rm(this.target, { recursive: true, force: true });
});
Given('the target is outside any Git repository', async function () {
  this.standalone = await mkdtemp(join(tmpdir(), 'factory-standalone-'));
  this.target = join(this.standalone, 'game');
  const probe = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: this.standalone });
  assert.notEqual(probe.status, 0);
});
Then('it reports that a target is required', function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stderr, /target.*required/i);
});
Then('the target uses the containing repository', function () {
  assert.equal(git(this, ['rev-parse', '--show-toplevel'], this.target).trim(), this.workspace);
});
Then('the target is a Git repository', function () {
  assert.equal(git(this, ['rev-parse', '--show-toplevel'], this.target).trim(), this.target);
});
Then("the factory's own files and unrelated uncommitted changes are as they were", async function () {
  assert.deepEqual(await unrelated(this), this.originalUnrelated);
  const files = git(this, ['log', '--format=', '--name-only', `${this.baseline}..HEAD`])
    .split('\n').filter(Boolean);
  const allowed = this.builtTargets ?? [relative(this.workspace, this.target)];
  assert.ok(files.every(file => allowed.some(folder => file.startsWith(folder + '/'))),
    'A factory commit included a file outside its target');
});

When('the factory builds the target {string} to completion', async function (name) {
  this.target = resolve(this.workspace, name);
  this.targetArgument = name;
  this.seedArgument = relative(this.workspace, this.seed);
  this.builtTargets ??= [];
  if (!this.builtTargets.includes(name)) this.builtTargets.push(name);
  runFactory.call(this, true);
  assert.equal(this.result.status, 0, this.result.stderr);
  if (!this.targetSnapshots.has(name)) this.targetSnapshots.set(name, await targetSnapshot(this.target));
});
When('the factory builds the same target using its absolute path', function () {
  this.targetArgument = this.target;
  this.seedArgument = this.seed;
  runFactory.call(this, true);
  assert.equal(this.result.status, 0, this.result.stderr);
});
Then('the target {string} is unchanged', async function (name) {
  assert.deepEqual(await targetSnapshot(resolve(this.workspace, name)), this.targetSnapshots.get(name));
});
Then('the targets {string} and {string} each have their own completed plan and committed work', async function (first, second) {
  for (const name of [first, second]) {
    const folder = resolve(this.workspace, name);
    const plan = await readFile(join(folder, '.factory', 'plan.md'), 'utf8');
    assert.match(plan, /^- \[x\] alpha$/m);
    assert.match(plan, /^- \[x\] beta$/m);
    assert.doesNotMatch(plan, /\[ \]/);
    assert.equal(git(this, ['show', `HEAD:${name}/.factory/plan.md`]), plan);
    for (const task of ['alpha', 'beta']) {
      assert.equal(git(this, ['show', `HEAD:${name}/${task}.txt`]), task + '\n');
    }
    assert.equal(git(this, ['status', '--porcelain', '--', name]), '');
  }
});
