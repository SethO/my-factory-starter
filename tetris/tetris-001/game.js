const WIDTH = 10;
const HEIGHT = 20;

const SHAPES = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};

function createBoard() {
  return Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null));
}

function createPiece(type) {
  if (!SHAPES[type]) throw new Error(`Unknown piece: ${type}`);
  return { type, cells: SHAPES[type].map(([x, y]) => [x, y]), x: 3, y: 0 };
}

function collides(board, piece, dx = 0, dy = 0, cells = piece.cells) {
  return cells.some(([cx, cy]) => {
    const x = piece.x + cx + dx;
    const y = piece.y + cy + dy;
    return x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && board[y][x] !== null);
  });
}

function move(board, piece, dx, dy) {
  if (collides(board, piece, dx, dy)) return false;
  piece.x += dx;
  piece.y += dy;
  return true;
}

function rotate(board, piece) {
  if (piece.type === 'O') return true;
  const rotated = piece.cells.map(([x, y]) => [3 - y, x]);
  // Normalize rotated cells so the piece keeps a compact local bounding box.
  const minX = Math.min(...rotated.map(([x]) => x));
  const minY = Math.min(...rotated.map(([, y]) => y));
  const cells = rotated.map(([x, y]) => [x - minX, y - minY]);
  for (const kick of [0, -1, 1, -2, 2]) {
    if (!collides(board, piece, kick, 0, cells)) {
      piece.x += kick;
      piece.cells = cells;
      return true;
    }
  }
  return false;
}

function lockPiece(board, piece) {
  for (const [cx, cy] of piece.cells) {
    const x = piece.x + cx;
    const y = piece.y + cy;
    if (y < 0) return false;
    board[y][x] = piece.type;
  }
  return true;
}

function clearLines(board) {
  let cleared = 0;
  for (let y = board.length - 1; y >= 0; y--) {
    if (board[y].every((cell) => cell !== null)) {
      board.splice(y, 1);
      board.unshift(Array(WIDTH).fill(null));
      cleared++;
      y++;
    }
  }
  return cleared;
}

module.exports = { WIDTH, HEIGHT, SHAPES, createBoard, createPiece, collides, move, rotate, lockPiece, clearLines };
