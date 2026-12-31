import { BOARD_WIDTH } from './game.js';

export const SCREEN_COLUMNS = 50;
export const SCREEN_ROWS = 23;

export function terminalFits({ columns = 80, rows = 24 } = {}) {
  return columns >= SCREEN_COLUMNS && rows >= SCREEN_ROWS;
}

export function renderGame({ board, active, score, lines, level, paused, gameOver }, viewport = {}) {
  if (!terminalFits(viewport)) {
    const { columns = 80, rows = 24 } = viewport;
    return [
      'Terminal too small - play suspended',
      `Resize to at least ${SCREEN_COLUMNS} columns x ${SCREEN_ROWS} rows`,
      'Q / Ctrl-C: quit',
    ].slice(0, Math.max(0, rows)).map(line => line.slice(0, Math.max(0, columns))).join('\n');
  }
  // Overlay the active piece without modifying the settled board.
  const display = board.map((row) => [...row]);
  if (active) {
    for (const [dx, dy] of active.cells) {
      const x = active.x + dx;
      const y = active.y + dy;
      if (display[y] && x >= 0 && x < BOARD_WIDTH) {
        display[y][x] = active.type;
      }
    }
  }

  const border = `+${'-'.repeat(BOARD_WIDTH * 2)}+`;
  const sidebar = new Map([
    [0, 'T E T R I S'],
    [1, '----------'],
    [2, `Score: ${score}`],
    [3, `Lines: ${lines}`],
    [4, `Level: ${level}`],
    [5, gameOver ? 'GAME OVER - R: restart' : paused ? 'PAUSED - P: resume' : 'Playing'],
    [7, 'Move: arrows / A D'],
    [8, 'Rotate: Up / W'],
    [9, 'Soft drop: Down / S'],
    [10, 'Hard drop: Space'],
    [11, 'Quit: Q / Ctrl-C'],
    [12, 'Pause: P | Restart: R'],
  ]);
  const rows = [border];
  const sidebarWidth = SCREEN_COLUMNS - (BOARD_WIDTH * 2 + 4);
  for (const [y, row] of display.entries()) {
    const label = sidebar.get(y);
    const cells = row.map((cell) => cell ? `${cell}${cell}` : '  ').join('');
    rows.push(`|${cells}|${label ? `  ${label.slice(0, sidebarWidth)}` : ''}`);
  }
  rows.push(border, 'Fill a row to clear it. Good luck!');
  return rows.join('\n');
}
