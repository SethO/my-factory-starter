export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

// Occupied cells in each tetromino's initial orientation.
export const SHAPES = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};

export function createBoard() {
  return Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null));
}

export const GRAVITY_MS = 800;

export function gravityInterval(game) {
  return Math.max(80, Math.floor(GRAVITY_MS * 0.8 ** (game.level - 1)));
}

function clearRows(game) {
  const remaining = game.board.filter(row => row.some(cell => cell === null));
  const cleared = BOARD_HEIGHT - remaining.length;
  if (!cleared) return;
  game.score += [0, 100, 300, 500, 800][cleared] * game.level;
  game.lines += cleared;
  game.level = 1 + Math.floor(game.lines / 10);
  game.board = [
    ...Array.from({ length: cleared }, () => Array(BOARD_WIDTH).fill(null)),
    ...remaining,
  ];
}

function canPlace(board, piece, x, y) {
  return piece.cells.every(([dx, dy]) => {
    const column = x + dx;
    const row = y + dy;
    return column >= 0 && column < BOARD_WIDTH && row >= 0 && row < BOARD_HEIGHT
      && board[row][column] === null;
  });
}

export function moveHorizontal(game, direction) {
  if (game.paused || game.gameOver || !game.active || (direction !== -1 && direction !== 1)) return false;
  const { active, board } = game;
  const nextX = active.x + direction;
  if (!canPlace(board, active, nextX, active.y)) return false;
  active.x = nextX;
  return true;
}

// Clockwise SRS kick offsets, with positive Y pointing down the board.
const KICKS = [
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
];
const I_KICKS = [
  [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
];

export function rotateClockwise(game) {
  const { active, board } = game;
  if (game.paused || game.gameOver || !active) return false;
  if (active.type === 'O') return true;
  const rotation = active.rotation;
  // I's spawn cells occupy row zero, one row above the usual SRS box.
  const [px, py] = active.type === 'I' ? [1.5, 0.5] : [1, 1];
  const cells = active.cells.map(([x, y]) => [px - (y - py), py + (x - px)]);
  const kicks = active.type === 'I' ? I_KICKS : KICKS;
  for (const [dx, dy] of kicks[rotation]) {
    const x = active.x + dx;
    const y = active.y + dy;
    if (!canPlace(board, { cells }, x, y)) continue;
    Object.assign(active, { cells, x, y, rotation: (rotation + 1) % 4 });
    return true;
  }
  return false;
}

function shuffleBag(random) {
  const bag = Object.keys(SHAPES);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function spawnPiece(game) {
  if (game.bag.length === 0) game.bag = shuffleBag(game.random);
  const type = game.bag.shift();
  const shape = SHAPES[type];
  const width = Math.max(...shape.map(([x]) => x)) + 1;
  const piece = {
    type,
    rotation: 0,
    cells: shape.map(([x, y]) => [x, y]),
    x: Math.floor((BOARD_WIDTH - width) / 2),
    y: 0,
  };
  // Leave the board intact if there is no room for another piece.
  game.gameOver = !canPlace(game.board, piece, piece.x, piece.y);
  game.active = game.gameOver ? null : piece;
}

export function stepGravity(game) {
  const { active, board } = game;
  if (game.paused || game.gameOver || !active) return false;
  if (canPlace(board, active, active.x, active.y + 1)) {
    active.y++;
  } else {
    for (const [dx, dy] of active.cells) {
      board[active.y + dy][active.x + dx] = active.type;
    }
    clearRows(game);
    spawnPiece(game);
  }
  return true;
}

// A soft drop advances one row, or locks immediately when supported.
export function softDrop(game) {
  return stepGravity(game);
}

export function hardDrop(game) {
  const { active, board } = game;
  if (game.paused || game.gameOver || !active) return false;
  while (canPlace(board, active, active.x, active.y + 1)) active.y++;
  return stepGravity(game);
}

export function togglePause(game) {
  if (game.gameOver) return false;
  game.paused = !game.paused;
  return true;
}

export function restartGame(game) {
  Object.assign(game, createGame(undefined, game.random));
}

export function createGame(type, random = Math.random) {
  if (type !== undefined && !Object.hasOwn(SHAPES, type)) {
    throw new Error(`Unknown tetromino: ${type}`);
  }
  const game = {
    board: createBoard(), active: null, bag: shuffleBag(random), random,
    score: 0, lines: 0, level: 1, paused: false, gameOver: false,
  };
  // An explicit starting type is useful for previews and deterministic tests.
  if (type !== undefined) {
    game.bag.splice(game.bag.indexOf(type), 1);
    game.bag.unshift(type);
  }
  spawnPiece(game);
  return game;
}
