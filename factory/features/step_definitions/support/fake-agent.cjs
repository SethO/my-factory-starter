#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const prompt = process.argv.slice(2).join(' ');
const role = prompt.match(/You are the (planner|doer|validator)\./)?.[1];
const previous = fs.readFileSync(process.env.FACTORY_TEST_CALLS, 'utf8').trim().split('\n')
  .filter(Boolean).map(JSON.parse);
fs.appendFileSync(process.env.FACTORY_TEST_CALLS, JSON.stringify({
  executable: process.argv[1], cwd: process.cwd(), args: process.argv.slice(2), role,
}) + '\n');
const plan = path.join(process.cwd(), '.factory', 'plan.md');
if (role === 'validator') {
  if (process.env.FACTORY_TEST_VALIDATOR_PREAMBLE) console.log(process.env.FACTORY_TEST_VALIDATOR_PREAMBLE);
  if (process.env.FACTORY_TEST_VALIDATOR_PROSE) {
    console.log('Looks fine.'); process.exit(0);
  }
  const count = previous.filter(call => call.role === 'validator').length;
  const mode = process.env.FACTORY_TEST_VALIDATOR;
  const satisfied = mode !== 'never' && (mode !== 'retry' || count > 0);
  console.log(JSON.stringify({ satisfied, findings: satisfied ? [] : ['Fix the runtime failure'] }));
  process.exit(0);
}
const prose = process.env.FACTORY_TEST_PROSE_PLAN;
if (role === 'planner') {
  if (!fs.existsSync(plan)) {
    fs.mkdirSync(path.dirname(plan), { recursive: true });
    fs.writeFileSync(plan, prose ? 'The work is alpha followed by beta. Finished so far: nothing.\n' : '- [ ] alpha\n- [ ] beta\n');
    console.log(JSON.stringify({ complete: false })); process.exit(0);
  }
  let text = fs.readFileSync(plan, 'utf8');
  if (prompt.includes('Mark the task just committed done')) {
    if (prose) {
      const done = ['alpha', 'beta'].filter(task => fs.existsSync(path.join(process.cwd(), task + '.txt')));
      text = 'The work is alpha followed by beta. Finished so far: ' + done.join(', ') + '.\n';
    } else text = text.replace(/^- \[ \] (.+)$/m, '- [x] $1');
    fs.writeFileSync(plan, text);
  }
  const complete = prose ? text.includes('alpha, beta.') : !/^- \[ \]/m.test(text);
  console.log(JSON.stringify({ complete })); process.exit(0);
}
if (role === 'doer') {
  const text = fs.readFileSync(plan, 'utf8');
  const task = prose
    ? ['alpha', 'beta'].find(name => !text.split('Finished so far: ')[1].includes(name))
    : text.match(/^- \[ \] (.+)$/m)?.[1];
  if (task) fs.writeFileSync(path.join(process.cwd(), process.env.FACTORY_TEST_PRODUCT || task + '.txt'), task + '\n');
  if (prompt.includes('Fix the runtime failure') && !prose && !text.includes('  - [x] Fix the runtime failure')) {
    fs.writeFileSync(plan, text.replace('- [ ] ' + task, '- [ ] ' + task + '\n  - [x] Fix the runtime failure'));
  }
  console.log(JSON.stringify({ task })); process.exit(0);
}
console.error('No machine role supplied');
process.exit(1);
