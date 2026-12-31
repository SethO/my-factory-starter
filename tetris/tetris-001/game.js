const WIDTH = 10;
const HEIGHT = 20;

const SHAPES = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};

function createBoard() { return Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null)); }
function createPiece(type) {
  if (!SHAPES[type]) throw new Error(`Unknown piece: ${type}`);
  return { type, cells: SHAPES[type].map(([x, y]) => [x, y]), x: 3, y: 0 };
}
function collides(board, piece, dx = 0, dy = 0, cells = piece.cells) {
  return cells.some(([cx, cy]) => {
    const x = piece.x + cx + dx, y = piece.y + cy + dy;
    return x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && board[y][x] !== null);
  });
}
function move(board, piece, dx, dy) {
  if (collides(board, piece, dx, dy)) return false;
  piece.x += dx; piece.y += dy; return true;
}
function rotate(board, piece) {
  if (piece.type === 'O') return true;
  const rotated = piece.cells.map(([x, y]) => [3 - y, x]);
  const minX = Math.min(...rotated.map(([x]) => x)), minY = Math.min(...rotated.map(([, y]) => y));
  const cells = rotated.map(([x, y]) => [x - minX, y - minY]);
  for (const kick of [0, -1, 1, -2, 2]) if (!collides(board, piece, kick, 0, cells)) {
    piece.x += kick; piece.cells = cells; return true;
  }
  return false;
}
function lockPiece(board, piece) {
  for (const [cx, cy] of piece.cells) {
    const x = piece.x + cx, y = piece.y + cy;
    if (y < 0) return false;
    board[y][x] = piece.type;
  }
  return true;
}
function clearLines(board) {
  let cleared = 0;
  for (let y = board.length - 1; y >= 0; y--) if (board[y].every((cell) => cell !== null)) {
    board.splice(y, 1); board.unshift(Array(WIDTH).fill(null)); cleared++; y++;
  }
  return cleared;
}

function startGame() {
  const board = createBoard(), types = Object.keys(SHAPES);
  let score = 0, lines = 0, piece, over = false, paused = false;
  const spawn = () => {
    piece = createPiece(types[Math.floor(Math.random() * types.length)]);
    if (collides(board, piece)) over = true;
  };
  spawn();
  const render = () => {
    const view = board.map((row) => row.slice());
    for (const [x, y] of piece.cells) {
      const px = piece.x + x, py = piece.y + y;
      if (py >= 0 && py < HEIGHT) view[py][px] = piece.type;
    }
    let output = '\x1b[H';
    output += `┌${'──'.repeat(WIDTH)}┐  TETRIS\n`;
    for (const row of view) output += `│${row.map((cell) => cell ? '[]' : '  ').join('')}│\n`;
    output += `└${'──'.repeat(WIDTH)}┘  Score: ${score}  Lines: ${lines}\n`;
    output += '←/→ move  ↓ soft drop  ↑ rotate  Space hard drop\nP pause  Q quit';
    if (paused) output += '  [PAUSED]';
    if (over) output += '  [GAME OVER — press Q]';
    process.stdout.write(output + '\x1b[J');
  };
  const tick = () => {
    if (!over && !paused && !move(board, piece, 0, 1)) {
      if (!lockPiece(board, piece)) over = true;
      else { const n = clearLines(board); lines += n; score += [0, 100, 300, 500, 800][n] || n * 200; spawn(); }
    }
    render();
  };
  process.stdout.write('\x1b[2J\x1b[?25l');
  readline.emitKeypressEvents(process.stdin);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.resume();
  const onKey = (_str, key) => {
    if (key.ctrl && key.name === 'c' || key.name === 'q') { clearInterval(timer); process.stdin.off('keypress', onKey); if (process.stdin.isTTY) process.stdin.setRawMode(false); process.stdout.write('\x1b[?25h\n'); process.exit(0); }
    if (over) return;
    if (key.name === 'p') paused = !paused;
    else if (!paused && key.name === 'left') move(board, piece, -1, 0);
    else if (!paused && key.name === 'right') move(board, piece, 1, 0);
    else if (!paused && key.name === 'up') rotate(board, piece);
    else if (!paused && key.name === 'down') { if (move(board, piece, 0, 1)) score++; }
    else if (!paused && key.name === 'space') {
      let distance = 0; while (move(board, piece, 0, 1)) distance++;
      score += distance * 2;
      if (!lockPiece(board, piece)) over = true;
      else { const n = clearLines(board); lines += n; score += [0, 100, 300, 500, 800][n] || n * 200; spawn(); }
    }
    render();
  };
  const readline = require('node:readline');
  process.stdin.on('keypress', onKey);
  const timer = setInterval(tick, 500);
  render();
}

if (require.main === module) startGame();
module.exports = { WIDTH, HEIGHT, SHAPES, createBoard, createPiece, collides, move, rotate, lockPiece, clearLines, startGame };
