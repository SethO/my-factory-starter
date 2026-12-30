import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, SHAPES } from '../src/game.js';
import { renderGame, SCREEN_COLUMNS, SCREEN_ROWS, terminalFits } from '../src/render.js';

for (const state of ['playing', 'paused', 'gameOver']) {
  test(`${state} display fits the minimum terminal with board, stats and controls`, () => {
    const game = createGame('T');
    if (state !== 'playing') game[state] = true;
    game.score = 123456789;
    game.lines = 12345;
    game.level = 1235;
    const before = JSON.stringify(game);
    const screen = renderGame(game, { columns: SCREEN_COLUMNS, rows: SCREEN_ROWS });
    const rows = screen.split('\n');
    assert.equal(rows.length, 23);
    assert.ok(rows.every(row => row.length <= SCREEN_COLUMNS));
    assert.equal(rows.filter(row => row.startsWith('|')).length, 20);
    assert.equal(rows.filter(row => row === '+--------------------+').length, 2);
    for (const label of ['Score: 123456789', 'Lines: 12345', 'Level: 1235',
      'Move:', 'Rotate:', 'Soft drop:', 'Hard drop:', 'Quit:', 'Pause:', 'Restart:']) {
      assert.ok(screen.includes(label), label);
    }
    if (state === 'paused') assert.match(screen, /PAUSED - P: resume/);
    if (state === 'gameOver') assert.match(screen, /GAME OVER - R: restart/);
    assert.equal(JSON.stringify(game), before);
  });
}

test('all seven pieces appear without changing the settled board', () => {
  for (const type of Object.keys(SHAPES)) {
    const game = createGame(type);
    game.board[19][0] = 'J';
    const screen = renderGame(game);
    assert.ok(screen.includes(type.repeat(2)));
    assert.ok(screen.includes('|JJ'));
    assert.equal(game.board.flat().filter(Boolean).length, 1);
  }
});

test('undersized displays stay within available rows and columns without mutating play', () => {
  const game = createGame();
  const before = JSON.stringify(game);
  for (const columns of [0, 1, 10, 49, 50, 80]) {
    for (const rows of [0, 1, 2, 22, 23, 24]) {
      const viewport = { columns, rows };
      assert.equal(terminalFits(viewport), columns >= SCREEN_COLUMNS && rows >= SCREEN_ROWS);
      const screen = renderGame(game, viewport);
      if (rows === 0) assert.equal(screen, '');
      else {
        assert.ok(screen.split('\n').length <= rows);
        assert.ok(screen.split('\n').every(line => line.length <= columns));
      }
      if (!terminalFits(viewport) && columns >= 18 && rows > 0) {
        assert.match(screen, /^Terminal too small/);
      }
    }
  }
  assert.equal(JSON.stringify(game), before);
  assert.match(renderGame(game), /T E T R I S/);
});
