import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_HEIGHT, SHAPES, createGame, stepGravity } from '../src/game.js';

for (const type of Object.keys(SHAPES)) {
  test(`${type} falls to the floor, locks, and spawns a fresh piece`, () => {
    const game = createGame(type, () => 0.5);
    const piece = game.active;
    const bottom = Math.max(...piece.cells.map(([, y]) => y));
    const distance = BOARD_HEIGHT - 1 - bottom;
    for (let i = 0; i < distance; i++) {
      assert.equal(stepGravity(game), true);
      assert.equal(game.active, piece);
      assert.equal(piece.y, i + 1);
      assert.ok(game.board.flat().every(cell => cell === null));
    }
    stepGravity(game);
    assert.notEqual(game.active, piece);
    assert.equal(game.active.y, 0);
    assert.equal(game.board.flat().filter(Boolean).length, 4);
    for (const [dx, dy] of piece.cells) {
      assert.equal(game.board[piece.y + dy][piece.x + dx], type);
    }
  });
}

test('gravity locks above settled blocks without overwriting them', () => {
  const game = createGame('O');
  const x = game.active.x;
  game.board[5][x] = 'I';
  for (let i = 0; i < 3; i++) stepGravity(game);
  assert.equal(game.active.y, 3);
  stepGravity(game);
  assert.equal(game.board[5][x], 'I');
  assert.deepEqual(game.board.slice(3, 5).map(row => row.slice(x, x + 2)), [
    ['O', 'O'], ['O', 'O'],
  ]);
  assert.equal(game.active.y, 0);
});

test('successive bags each contain all seven shapes once', () => {
  let calls = 0;
  const game = createGame(undefined, () => (++calls % 10) / 10);
  const types = [];
  for (let i = 0; i < 21; i++) {
    types.push(game.active.type);
    // Keep the test focused on bag order rather than filling the board.
    game.active.y = BOARD_HEIGHT - 1 - Math.max(...game.active.cells.map(([, y]) => y));
    stepGravity(game);
    for (const row of game.board) row.fill(null);
  }
  for (let i = 0; i < types.length; i += 7) {
    assert.deepEqual(types.slice(i, i + 7).sort(), Object.keys(SHAPES).sort());
  }
  assert.ok(calls >= 18);
});

test('a blocked spawn stops gravity without overwriting the board', () => {
  const game = createGame('O');
  game.active.y = BOARD_HEIGHT - 2;
  game.board[0].fill('J', 3, 7);
  stepGravity(game);
  assert.equal(game.active, null);
  const snapshot = game.board.map(row => [...row]);
  assert.equal(stepGravity(game), false);
  assert.deepEqual(game.board, snapshot);
});
