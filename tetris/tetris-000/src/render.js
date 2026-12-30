import { BOARD_WIDTH } from './game.js';

export function renderGame({ board, active, score, lines, level, paused, gameOver }) {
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
    [0, 'TETRIS'],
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
  for (const [y, row] of display.entries()) {
    const label = sidebar.get(y);
    const cells = row.map((cell) => cell ? `${cell}${cell}` : '  ').join('');
    rows.push(`|${cells}|${label ? `  ${label}` : ''}`);
  }
  rows.push(border, 'Left/Right: move | Q: quit');
  return rows.join('\n');
}
