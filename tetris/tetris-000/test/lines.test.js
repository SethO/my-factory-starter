import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_HEIGHT, BOARD_WIDTH, GRAVITY_MS, createGame, gravityInterval, hardDrop, stepGravity } from '../src/game.js';
import { renderGame } from '../src/render.js';

function prepareClear(count) {
  const game = createGame('I');
  // A vertical I completes one to four rows at once.
  game.active.cells = [[0, 0], [0, 1], [0, 2], [0, 3]];
  game.active.x = 4;
  for (let y = BOARD_HEIGHT - count; y < BOARD_HEIGHT; y++) {
    game.board[y].fill('J');
    game.board[y][4] = null;
  }
  return game;
}

test('new games start at zero score and lines with level-one gravity', () => {
  const game = createGame();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(gravityInterval(game), GRAVITY_MS);
});

for (const [count, points] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  test(`clearing ${count} rows awards ${points} points and collapses the board`, () => {
    const game = prepareClear(count);
    game.board[10][0] = 'T';
    hardDrop(game);
    assert.equal(game.score, points);
    assert.equal(game.lines, count);
    assert.equal(game.level, 1);
    assert.equal(game.board.length, BOARD_HEIGHT);
    assert.ok(game.board.every(row => row.length === BOARD_WIDTH));
    assert.equal(game.board[10 + count][0], 'T');
    assert.ok(game.board.slice(0, count).flat().every(cell => cell === null));
    assert.equal(game.board.flat().filter(Boolean).length, 5 - count);
    assert.ok(game.active);
    game.board[0][0] = 'Z';
    if (count > 1) assert.equal(game.board[1][0], null);
  });
}

test('nonadjacent full rows collapse together while partial rows keep their order', () => {
  const game = prepareClear(1);
  game.board[17].fill('S');
  game.board[17][4] = null;
  game.board[18][0] = 'T';
  hardDrop(game);
  assert.equal(game.lines, 2);
  assert.equal(game.score, 300);
  assert.equal(game.board[19][0], 'T');
  assert.equal(game.board[19][4], 'I');
  assert.equal(game.board[18][4], 'I');
});

test('gravity clears on locking, not before, and spawns after clearing', () => {
  const game = createGame('I');
  game.board[0].fill('J');
  game.active.y = BOARD_HEIGHT - 1;
  stepGravity(game);
  assert.equal(game.lines, 1);
  assert.ok(game.active, 'cleared spawn row must not block the next piece');
  assert.equal(game.board[19].filter(Boolean).length, 4);
});

test('ten-line thresholds raise level and speed; scoring uses the pre-clear level', () => {
  const game = prepareClear(4);
  game.lines = 8;
  hardDrop(game);
  assert.equal(game.lines, 12);
  assert.equal(game.level, 2);
  assert.equal(game.score, 800);
  assert.equal(gravityInterval(game), 640);

  const next = prepareClear(2);
  game.board = next.board;
  game.active = next.active;
  hardDrop(game);
  assert.equal(game.lines, 14);
  assert.equal(game.score, 1400);
  game.level = 100;
  assert.equal(gravityInterval(game), 80);
});

test('locking without a clear does not change progression', () => {
  const game = createGame();
  hardDrop(game);
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
});

test('screen displays live progression within 24 rows', () => {
  const game = prepareClear(4);
  game.lines = 8;
  hardDrop(game);
  const screen = renderGame(game);
  assert.match(screen, /Score: 800/);
  assert.match(screen, /Lines: 12/);
  assert.match(screen, /Level: 2/);
  assert.ok(screen.split('\n').length <= 24);
});
