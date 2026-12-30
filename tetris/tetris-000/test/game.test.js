import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_WIDTH, SHAPES, createGame, moveHorizontal } from '../src/game.js';
import { renderGame } from '../src/render.js';

for (const type of Object.keys(SHAPES)) {
  test(`${type} moves both ways and stops at each board edge`, () => {
    const game = createGame(type);
    const start = game.active.x;
    assert.equal(moveHorizontal(game, -1), true);
    assert.equal(game.active.x, start - 1);
    assert.equal(moveHorizontal(game, 1), true);
    assert.equal(game.active.x, start);
    for (let i = 0; i < BOARD_WIDTH; i++) moveHorizontal(game, -1);
    assert.equal(Math.min(...game.active.cells.map(([x]) => x + game.active.x)), 0);
    assert.equal(moveHorizontal(game, -1), false);
    for (let i = 0; i < BOARD_WIDTH; i++) moveHorizontal(game, 1);
    assert.equal(Math.max(...game.active.cells.map(([x]) => x + game.active.x)), BOARD_WIDTH - 1);
    assert.equal(moveHorizontal(game, 1), false);
    assert.ok(game.board.every(row => row.every(cell => cell === null)));
    assert.equal(renderGame(game).split('\n').length, 23);
  });
}

test('horizontal movement cannot overlap settled cells', () => {
  const game = createGame('O');
  game.board[0][game.active.x - 1] = 'I';
  const start = game.active.x;
  assert.equal(moveHorizontal(game, -1), false);
  assert.equal(game.active.x, start);
});
