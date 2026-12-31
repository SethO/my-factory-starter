const test = require('node:test');
const assert = require('node:assert/strict');
const { WIDTH, HEIGHT, createBoard, createPiece, move, clearLines } = require('./game');

test('creates the expected empty board and valid piece', () => {
  const board = createBoard();
  assert.equal(board.length, HEIGHT);
  assert.equal(board[0].length, WIDTH);
  assert.equal(createPiece('T').cells.length, 4);
});

test('movement stops at the board edge', () => {
  const board = createBoard(), piece = createPiece('O');
  assert.equal(move(board, piece, -5, 0), false);
  assert.equal(move(board, piece, 1, 0), true);
});

test('clears a full row and inserts an empty row at top', () => {
  const board = createBoard();
  board[HEIGHT - 1].fill('I');
  assert.equal(clearLines(board), 1);
  assert.ok(board[0].every((cell) => cell === null));
});
