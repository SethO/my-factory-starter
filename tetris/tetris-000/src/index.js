import { emitKeypressEvents } from 'node:readline';
import { createGame, gravityInterval, hardDrop, moveHorizontal, restartGame, rotateClockwise, softDrop, stepGravity, togglePause } from './game.js';
import { renderGame, terminalFits } from './render.js';

const game = createGame();
const input = process.stdin;
const output = process.stdout;

// Piped output remains a plain, finite preview without terminal escape codes.
if (!input.isTTY || !output.isTTY) {
  output.write(`${renderGame(game)}\n`);
} else {
  const wasRaw = input.isRaw;
  let closed = false;
  let gravityTimer;
  const viewport = () => ({ columns: output.columns ?? 80, rows: output.rows ?? 24 });
  const draw = () => output.write(`\x1b[H${renderGame(game, viewport()).replaceAll('\n', '\r\n')}\x1b[J`);
  const onResize = () => {
    draw();
    scheduleGravity();
  };
  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearTimeout(gravityTimer);
    input.removeListener('keypress', onKey);
    output.removeListener('resize', onResize);
    input.setRawMode(Boolean(wasRaw));
    input.pause();
    output.write('\x1b[?25h\x1b[?1049l');
  };
  const quit = () => {
    cleanup();
    process.exit(0);
  };
  const onKey = (text, key = {}) => {
    if (key.name === 'q' || (key.ctrl && key.name === 'c')) return quit();
    if (!terminalFits(viewport())) return;
    if (key.name === 'p' || key.name === 'r') {
      if (key.name === 'r') restartGame(game);
      else togglePause(game);
      draw();
      scheduleGravity();
      return;
    }
    const previousLevel = game.level;
    const direction = key.name === 'left' || key.name === 'a' ? -1
      : key.name === 'right' || key.name === 'd' ? 1 : 0;
    if (direction && moveHorizontal(game, direction)) draw();
    if ((key.name === 'up' || key.name === 'w') && rotateClockwise(game)) draw();
    if ((key.name === 'down' || key.name === 's') && softDrop(game)) draw();
    if (key.name === 'space' && hardDrop(game)) draw();
    if (game.gameOver || game.level !== previousLevel) scheduleGravity();
  };
  const scheduleGravity = () => {
    clearTimeout(gravityTimer);
    if (closed || game.paused || game.gameOver || !terminalFits(viewport())) return;
    gravityTimer = setTimeout(() => {
      if (stepGravity(game)) draw();
      scheduleGravity();
    }, gravityInterval(game));
  };

  process.on('exit', cleanup);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, quit);
  input.on('end', quit);
  output.on('resize', onResize);
  emitKeypressEvents(input);
  input.on('keypress', onKey);
  input.setRawMode(true);
  input.resume();
  output.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  draw();
  scheduleGravity();
}
