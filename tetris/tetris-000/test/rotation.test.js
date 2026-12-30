import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_WIDTH, SHAPES, createGame, moveHorizontal, rotateClockwise } from '../src/game.js';

function assertValid(game) {
  const { active, board } = game;
  assert.equal(new Set(active.cells.map(cell => cell.join(','))).size, 4);
  for (const [dx, dy] of active.cells) {
    const x = active.x + dx;
    const y = active.y + dy;
    assert.ok(x >= 0 && x < BOARD_WIDTH && y >= 0 && y < board.length);
    assert.equal(board[y][x], null);
  }
}

for (const type of Object.keys(SHAPES)) {
  test(`${type} returns to its original cells after four clockwise rotations`, () => {
    const game = createGame(type);
    game.active.y = 5;
    const original = structuredClone(game.active);
    for (let i = 0; i < 4; i++) {
      assert.equal(rotateClockwise(game), true);
      assertValid(game);
    }
    assert.deepEqual(game.active, original);
    assert.ok(game.board.flat().every(cell => cell === null));
  });

  test(`${type} rotates safely at spawn and beside both walls`, () => {
    const game = createGame(type);
    assert.equal(rotateClockwise(game), true);
    assertValid(game);
    game.active.y = 5;
    for (const direction of [-1, 1]) {
      while (moveHorizontal(game, direction)) { /* reach wall */ }
      for (let i = 0; i < 4; i++) {
        assert.equal(rotateClockwise(game), true);
        assertValid(game);
      }
    }
  });
}

test('T kicks left when a settled block prevents rotation in place', () => {
  const game = createGame('T');
  game.active.y = 5;
  const x = game.active.x;
  game.board[7][x + 1] = 'J';
  const board = structuredClone(game.board);
  assert.equal(rotateClockwise(game), true);
  assert.equal(game.active.x, x - 1);
  assert.equal(game.active.rotation, 1);
  assertValid(game);
  assert.deepEqual(game.board, board);
});

test('floor kick keeps a rotating T inside the board', () => {
  const game = createGame('T');
  game.active.y = 18;
  assert.equal(rotateClockwise(game), true);
  assert.equal(game.active.y, 17);
  assertValid(game);
});

test('blocked rotation leaves the piece and board unchanged', () => {
  const game = createGame('T');
  game.active.y = 5;
  for (const row of game.board) row.fill('J');
  for (const [dx, dy] of game.active.cells) {
    game.board[game.active.y + dy][game.active.x + dx] = null;
  }
  const active = structuredClone(game.active);
  const board = structuredClone(game.board);
  assert.equal(rotateClockwise(game), false);
  assert.deepEqual(game.active, active);
  assert.deepEqual(game.board, board);
});

test('rotation without an active piece is a no-op', () => {
  const game = createGame();
  game.active = null;
  assert.equal(rotateClockwise(game), false);
});
