const border = `+${'-'.repeat(20)}+`;
const sidebar = new Map([
  [0, 'TETRIS'],
  [2, 'Score: 0'],
  [3, 'Lines: 0'],
  [4, 'Level: 1'],
  [7, 'Static preview'],
]);

const rows = [border];
for (let row = 0; row < 20; row += 1) {
  const label = sidebar.get(row);
  rows.push(`|${' '.repeat(20)}|${label ? `  ${label}` : ''}`);
}
rows.push(border, 'Gameplay controls coming soon.');

// Twenty board rows plus borders and a footer leave room in a 24-row terminal.
process.stdout.write(`${rows.join('\n')}\n`);
