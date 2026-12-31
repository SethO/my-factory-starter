import { Given, Then } from '@cucumber/cucumber';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { join } from 'node:path';

async function calls(world, role) {
  return (await readFile(world.calls, 'utf8')).trim().split('\n').filter(Boolean)
    .map(JSON.parse).filter(call => call.role === role);
}
Given('the doer does the next task in the plan', function () { this.productFile = ''; });
Given('the validator is always satisfied', function () { this.validatorMode = 'always'; });
Given('the validator is never satisfied', function () { this.validatorMode = 'never'; });
Given('the validator is not satisfied the first time', function () { this.validatorMode = 'retry'; });
Given('the factory allows at most three attempts per pass', function () { this.attempts = 3; });
Given('the doer cannot be run', function () {
  this.agentArgs = ['--doer', join(this.agentBin, 'missing-agent')];
});
Given('the doer writes a file called SENTINEL', function () { this.productFile = 'SENTINEL'; });
Given('the planner keeps its plan in prose', function () { this.prosePlan = true; });
Given('the doer keeps its plan in prose', function () { this.prosePlan = true; });
Given("the validator's lens is testability", function () { this.lens = 'testability'; });
Given('the validator says {string} before its result', function (text) { this.validatorPreamble = text; });
Given('the validator answers in prose, with no result', function () { this.validatorProse = true; });
Then("the doer's chosen harness has been called", async function () {
  assert.ok((await calls(this, 'doer')).some(call => call.executable === this.chosenAgent));
});
Then('it reports that it could not run the doer', function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stderr, /could not run the doer/i);
});
Then('the doer was pointed at the plan and at the seed', async function () {
  const [call] = await calls(this, 'doer');
  assert.equal(call.cwd, this.target);
  assert.ok(call.args.join(' ').includes(this.seed));
  assert.ok(call.args.join(' ').includes(join(this.target, '.factory', 'plan.md')));
});
Then('the doer has been called three times', async function () { assert.equal((await calls(this, 'doer')).length, 3); });
Then('the doer has been called twice', async function () { assert.equal((await calls(this, 'doer')).length, 2); });
Then('the doer has been called once', async function () { assert.equal((await calls(this, 'doer')).length, 1); });
Then('the doer has not been called', async function () { assert.equal((await calls(this, 'doer')).length, 0); });
Then('the planner was asked for a result with the field {string}', async function (field) {
  const list = await calls(this, 'planner');
  assert.ok(list.length);
  for (const call of list) {
    assert.match(call.args.join(' '), /JSON/);
    assert.ok(call.args.join(' ').includes('"' + field + '"'));
  }
});
Then('the validator was asked for a result with the fields {string} and {string}', async function (a, b) {
  const [call] = await calls(this, 'validator');
  assert.match(call.args.join(' '), /JSON/);
  for (const field of [a, b]) assert.ok(call.args.join(' ').includes('"' + field + '"'));
});
Then('it reports that the pass hit its limit', function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stderr, /pass hit its limit/i);
});
Then("it reports that it could not read the validator's result", function () {
  assert.notEqual(this.result.status, 0);
  assert.match(this.result.stderr, /could not read the validator's result/i);
});
Then('the validator was given the work for the second task', async function () {
  const [call] = await calls(this, 'validator');
  assert.match(call.args.join(' '), /beta\.txt/);
  assert.match(call.args.join(' '), /\+beta/);
});
Then('it was not given the work for the first task', async function () {
  const [call] = await calls(this, 'validator');
  assert.doesNotMatch(call.args.join(' '), /alpha\.txt/);
});
Then('the validator was given {string}', async function (text) {
  const [call] = await calls(this, 'validator');
  assert.ok(call.args.join(' ').includes(text));
});
Then("the doer was given the validator's findings", async function () {
  const list = await calls(this, 'doer');
  assert.ok(list.length >= 2);
  assert.ok(list[1].args.join(' ').includes('Fix the runtime failure'));
});
