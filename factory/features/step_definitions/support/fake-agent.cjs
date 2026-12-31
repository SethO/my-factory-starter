#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

fs.appendFileSync(process.env.FACTORY_TEST_CALLS, JSON.stringify({
  executable: process.argv[1], cwd: process.cwd(), args: process.argv.slice(2),
}) + '\n');

if (process.env.FACTORY_TEST_PREAMBLE) console.log(process.env.FACTORY_TEST_PREAMBLE);
if (process.env.FACTORY_TEST_PROSE_ONLY) {
  console.log('I have done some work.');
  process.exit(0);
}

const plan = path.join(process.cwd(), '.factory', 'plan.md');
if (process.env.FACTORY_TEST_PROSE_PLAN) {
  const tasks = ['alpha', 'beta'];
  const done = tasks.filter(task => fs.existsSync(path.join(process.cwd(), task + '.txt')));
  const next = tasks.find(task => !done.includes(task));
  fs.mkdirSync(path.dirname(plan), { recursive: true });
  if (fs.existsSync(plan) && next) {
    fs.writeFileSync(path.join(process.cwd(), next + '.txt'), next + '\n');
    done.push(next);
  }
  fs.writeFileSync(plan, `The work is alpha followed by beta. Finished so far: ${done.join(', ') || 'nothing'}.\n`);
  console.log(JSON.stringify({ complete: done.length === tasks.length }));
  process.exit(0);
}
if (!fs.existsSync(plan)) {
  fs.mkdirSync(path.dirname(plan), { recursive: true });
  fs.writeFileSync(plan, '- [ ] alpha\n- [ ] beta\n');
  console.log(JSON.stringify({ complete: false }));
} else {
  const text = fs.readFileSync(plan, 'utf8');
  const next = text.match(/^- \[ \] (.+)$/m);
  if (next) {
    const task = next[1];
    fs.writeFileSync(path.join(process.cwd(), process.env.FACTORY_TEST_PRODUCT || task + '.txt'), task + '\n');
    fs.writeFileSync(plan, text.replace(next[0], '- [x] ' + task));
    console.log(JSON.stringify({ complete: false, task }));
  } else {
    console.log(JSON.stringify({ complete: true }));
  }
}
