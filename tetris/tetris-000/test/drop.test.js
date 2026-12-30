import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_HEIGHT, SHAPES, createGame, hardDrop, rotateClockwise, softDrop } from '../src/game.js';

for (const type of Object.keys(SHAPES)) {
  for (const drop of [softDrop, hardDrop]) {
    test(`${drop.name} lands and locks ${type} at the floor`, () => {
      const game = createGame(type, () => 0.5);
      const piece = game.active;
      const distance = BOARD_HEIGHT - 1 - Math.max(...piece.cells.map(([, y]) => y));
      if (drop === softDrop) {
        for (let i = 0; i < distance; i++) {
          assert.equal(drop(game), true);
          assert.equal(game.active, piece);
          assert.equal(piece.y, i + 1);
          assert.ok(game.board.flat().every(cell => cell === null));
        }
      }
      assert.equal(drop(game), true);
      assert.equal(piece.y, distance);
      assert.notEqual(game.active, piece);
      assert.equal(game.active.y, 0);
      assert.equal(game.board.flat().filter(Boolean).length, 4);
      for (const [dx, dy] of piece.cells) {
        assert.equal(game.board[piece.y + dy][piece.x + dx], type);
      }
    });
  }
}

for (const drop of [softDrop, hardDrop]) {
  test(`${drop.name} stops a rotated piece above an obstacle without overlap`, () => {
    const game = createGame('T', () => 0.5);
    rotateClockwise(game);
    const piece = game.active;
    const [dx, dy] = piece.cells.reduce((bottom, cell) => cell[1] > bottom[1] ? cell : bottom);
    game.board[8][piece.x + dx] = 'J';
    const distance = 7 - dy;
    if (drop === softDrop) {
      for (let i = 0; i < distance; i++) drop(game);
    }
    drop(game);
    assert.equal(piece.y, distance);
    assert.notEqual(game.active, piece);
    assert.equal(game.active.y, 0);
    assert.equal(game.board[8][piece.x + dx], 'J');
    assert.equal(game.board.flat().filter(Boolean).length, 5);
    for (const [x, y] of piece.cells) {
      assert.equal(game.board[piece.y + y][piece.x + x], 'T');
    }
  });

  test(`${drop.name} locks an already supported piece and safely handles a blocked spawn`, () => {
    const game = createGame('O');
    game.active.y = BOARD_HEIGHT - 2;
    game.board[0].fill('J', 3, 7);
    assert.equal(drop(game), true);
    assert.equal(game.active, null);
    const snapshot = game.board.map(row => [...row]);
    assert.equal(drop(game), false);
    assert.deepEqual(game.board, snapshot);
  });
}
