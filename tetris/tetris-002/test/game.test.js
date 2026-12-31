import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createGame, moveHorizontal, rotateClockwise, stepGravity, softDrop, hardDrop, togglePause, restartGame, gravityInterval, BOARD_HEIGHT, BOARD_WIDTH } from '../src/game.js';
import { renderGame, terminalFits, SCREEN_ROWS } from '../src/render.js';

const filledBoard = () => Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null));

test('npm start emits a finite preview when run without a TTY', () => {
  const result = spawnSync('npm', ['start'], { encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /T E T R I S/);
  assert.equal(result.stdout.trimEnd().split('\n').slice(-SCREEN_ROWS).length, SCREEN_ROWS);
});

test('creates a valid board and active tetromino; explicit type is deterministic', () => {
  const game = createGame('O', () => 0);
  assert.equal(game.board.length, BOARD_HEIGHT);
  assert.ok(game.board.every(row => row.length === BOARD_WIDTH && row.every(cell => cell === null)));
  assert.equal(game.active.type, 'O');
  assert.equal(game.active.cells.length, 4);
  assert.equal(game.active.x, 4);
  assert.equal(game.active.y, 0);
});

test('movement and rotation respect bounds, pause and game over', () => {
  const game = createGame('O');
  assert.equal(moveHorizontal(game, -1), true);
  for (let i = 0; i < 10; i++) moveHorizontal(game, -1);
  assert.equal(moveHorizontal(game, -1), false);
  assert.equal(moveHorizontal(game, 0), false);
  assert.equal(rotateClockwise(game), true);
  togglePause(game);
  assert.equal(moveHorizontal(game, 1), false);
  assert.equal(rotateClockwise(game), false);
  assert.equal(stepGravity(game), false);
  game.paused = false;
  game.gameOver = true;
  assert.equal(moveHorizontal(game, 1), false);
  assert.equal(rotateClockwise(game), false);
});

test('gravity advances and locks a piece, then spawns a new one', () => {
  const game = createGame('O', () => 0);
  const first = game.active;
  assert.equal(stepGravity(game), true);
  assert.equal(game.active, first);
  while (game.active === first) stepGravity(game);
  assert.equal(game.board[18][4], 'O');
  assert.equal(game.board[19][4], 'O');
  assert.ok(['I', 'T', 'S', 'Z', 'J', 'L'].includes(game.active.type));
});

test('soft drop advances and hard drop locks at the bottom', () => {
  const game = createGame('O', () => 0);
  assert.equal(softDrop(game), true);
  assert.equal(game.active.y, 1);
  assert.equal(hardDrop(game), true);
  assert.equal(game.board[18][4], 'O');
  assert.equal(game.board[19][5], 'O');
});

test('clears full lines and awards score scaled by level', () => {
  const game = createGame('O', () => 0);
  game.board[18] = Array(BOARD_WIDTH).fill('T');
  game.board[19] = Array(BOARD_WIDTH).fill('J');
  for (const row of game.board.slice(18)) {
    row[4] = null;
    row[5] = null;
  }
  game.active.x = 4;
  game.active.y = 0;
  assert.equal(hardDrop(game), true);
  assert.equal(game.lines, 2);
  assert.equal(game.score, 300);
  assert.equal(game.level, 1);
  assert.ok(game.board.slice(0, 2).every(row => row.every(cell => cell === null)));
});

test('top-out, pause, restart and gravity speed behave correctly', () => {
  const game = createGame('O', () => 0);
  game.board[0][4] = 'T';
  game.board[0][5] = 'T';
  game.active.y = 18;
  hardDrop(game);
  assert.equal(game.gameOver, true);
  assert.equal(game.active, null);
  assert.equal(togglePause(game), false);
  restartGame(game);
  assert.equal(game.gameOver, false);
  assert.equal(game.score, 0);
  assert.equal(gravityInterval({ level: 1 }), 800);
  assert.equal(gravityInterval({ level: 20 }), 80);
});

test('rendering includes game state and stays within the terminal height', () => {
  const game = createGame('T');
  const output = renderGame(game);
  assert.match(output, /Score: 0/);
  assert.match(output, /Rotate: Up \/ W/);
  assert.equal(output.split('\n').length, SCREEN_ROWS);
  assert.ok(output.split('\n').every(row => row.length <= 50));
  const hugeScore = renderGame({ ...game, score: 12345678901234567890, lines: 1234567890 });
  assert.ok(hugeScore.split('\n').every(row => row.length <= 50));
  assert.equal(terminalFits({ columns: 50, rows: 23 }), true);
  assert.equal(terminalFits({ columns: 49, rows: 24 }), false);
  assert.equal(renderGame(game, { columns: 20, rows: 2 }).split('\n').length, 2);
});
