import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, hardDrop, moveHorizontal, restartGame, rotateClockwise, softDrop, stepGravity, togglePause } from '../src/game.js';
import { renderGame } from '../src/render.js';

function assertFrozen(game) {
  const before = JSON.stringify(game);
  for (const action of [stepGravity, softDrop, hardDrop, rotateClockwise]) {
    assert.equal(action(game), false);
  }
  assert.equal(moveHorizontal(game, -1), false);
  assert.equal(moveHorizontal(game, 1), false);
  assert.equal(JSON.stringify(game), before);
}

test('blocked spawn ends play without overwriting settled cells', () => {
  const game = createGame('O');
  game.bag = ['O'];
  game.board[0][4] = 'J';
  hardDrop(game);
  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
  assert.equal(game.board[0][4], 'J');
  assert.equal(game.board.flat().filter(Boolean).length, 5);
  assertFrozen(game);
  assert.equal(togglePause(game), false);
  assert.match(renderGame(game), /GAME OVER - R: restart/);
  assert.ok(renderGame(game).split('\n').length <= 24);
});

test('pause freezes all piece actions and resume allows gravity again', () => {
  const game = createGame('T');
  assert.equal(togglePause(game), true);
  assert.equal(game.paused, true);
  assertFrozen(game);
  assert.match(renderGame(game), /PAUSED - P: resume/);
  assert.ok(renderGame(game).split('\n').length <= 24);
  togglePause(game);
  assert.equal(game.paused, false);
  assert.equal(stepGravity(game), true);
  assert.equal(game.active.y, 1);
});

for (const state of ['paused', 'gameOver']) {
  test(`restart resets a ${state} game and retains its random source`, () => {
    const random = () => 0.5;
    const game = createGame('O', random);
    game[state] = true;
    game.board[19][0] = 'J';
    game.score = 900;
    game.lines = 12;
    game.level = 2;
    restartGame(game);
    assert.equal(game.random, random);
    assert.equal(game.paused, false);
    assert.equal(game.gameOver, false);
    assert.equal(game.score, 0);
    assert.equal(game.lines, 0);
    assert.equal(game.level, 1);
    assert.ok(game.board.flat().every(cell => cell === null));
    assert.ok(game.active);
    assert.equal(game.bag.length, 6);
    assert.equal(stepGravity(game), true);
  });
}
