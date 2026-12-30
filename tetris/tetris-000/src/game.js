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

export function moveHorizontal(game, direction) {
  if (!game.active || (direction !== -1 && direction !== 1)) return false;
  const { active, board } = game;
  const nextX = active.x + direction;
  const blocked = active.cells.some(([dx, dy]) => {
    const x = nextX + dx;
    const y = active.y + dy;
    return x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT || board[y][x] !== null;
  });
  if (blocked) return false;
  active.x = nextX;
  return true;
}

export function createGame(type = 'T') {
  const shape = SHAPES[type];
  if (!shape) throw new Error(`Unknown tetromino: ${type}`);
  const width = Math.max(...shape.map(([x]) => x)) + 1;
  return {
    board: createBoard(),
    active: {
      type,
      cells: shape.map(([x, y]) => [x, y]),
      x: Math.floor((BOARD_WIDTH - width) / 2),
      y: 0,
    },
  };
}
