import { Given, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

Given('no seed is chosen', function () { this.omitSeed = true; });
Given('the seed has been deleted', async function () { await rm(this.seed); });
Then('it reports that there is no seed', function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stderr, /no seed/i);
});
Then('no agent has been called', async function () {
  assert.equal(await readFile(this.calls, 'utf8'), '');
});
Then('there is a plan', async function () {
  assert.ok((await readFile(join(this.target, '.factory', 'plan.md'), 'utf8')).trim());
});
Then('the plan shows every task as not done', async function () {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  const tasks = [...plan.matchAll(/^- \[([ x])\] (.+)$/gm)];
  assert.ok(tasks.length);
  assert.ok(tasks.every(task => task[1] === ' '));
});
Then('there are no new work commits', function () {
  const result = spawnSync('git', ['log', '--format=%H', '--', 'target', ':!target/.factory'], {
    cwd: this.workspace, encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
});
Then('the plan still has those three tasks', async function () {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  assert.deepEqual([...plan.matchAll(/^- \[[ x]\] (.+)$/gm)].map(task => task[1]), ['alpha', 'beta', 'gamma']);
});
Then(/^the plan is \.factory\/plan\.md in the target$/, async function () {
  assert.ok((await readFile(join(this.target, '.factory', 'plan.md'), 'utf8')).trim());
});
Then("there is no plan in the factory's folder", async function () {
  await assert.rejects(readFile(join(this.workspace, '.factory', 'plan.md')), { code: 'ENOENT' });
});
Then('the plan shows the first two tasks as done', async function () {
  const plan = await readFile(join(this.target, '.factory', 'plan.md'), 'utf8');
  assert.match(plan, /^- \[x\] alpha$/m);
  assert.match(plan, /^- \[x\] beta$/m);
  assert.match(plan, /^- \[ \] gamma$/m);
});
Given('the agent keeps its plan in prose', function () { this.prosePlan = true; });
Then('the work for alpha and beta has been committed', function () {
  for (const task of ['alpha', 'beta']) {
    const result = spawnSync('git', ['show', `HEAD:target/${task}.txt`], { cwd: this.workspace, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, task + '\n');
  }
});
