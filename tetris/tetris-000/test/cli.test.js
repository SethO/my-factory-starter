import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const root = new URL('../', import.meta.url);

test('npm start prints a finite, escape-free preview when redirected', () => {
  const result = spawnSync('npm', ['start', '--silent'], {
    cwd: root, encoding: 'utf8', timeout: 5000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trimEnd().split('\n').length, 23);
  assert.ok(!result.stdout.includes('\x1b'));
  assert.match(result.stdout, /Score/);
});

test('interactive controls and clean terminal shutdown (POSIX PTY)', {
  skip: process.platform === 'win32', timeout: 20000,
}, t => {
  const result = spawnSync('python3', ['test/terminal-smoke.py'], {
    cwd: root, encoding: 'utf8', timeout: 18000,
  });
  if (result.error?.code === 'ENOENT') return t.skip('python3 is needed for the PTY smoke test');
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
