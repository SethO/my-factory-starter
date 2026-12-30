import { emitKeypressEvents } from 'node:readline';
import { createGame, GRAVITY_MS, hardDrop, moveHorizontal, rotateClockwise, softDrop, stepGravity } from './game.js';
import { renderGame } from './render.js';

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
  const draw = () => output.write(`\x1b[H${renderGame(game)}\x1b[J`);
  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(gravityTimer);
    input.removeListener('keypress', onKey);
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
    const direction = key.name === 'left' || key.name === 'a' ? -1
      : key.name === 'right' || key.name === 'd' ? 1 : 0;
    if (direction && moveHorizontal(game, direction)) draw();
    if ((key.name === 'up' || key.name === 'w') && rotateClockwise(game)) draw();
    if ((key.name === 'down' || key.name === 's') && softDrop(game)) draw();
    if (key.name === 'space' && hardDrop(game)) draw();
  };

  process.on('exit', cleanup);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, quit);
  input.on('end', quit);
  emitKeypressEvents(input);
  input.on('keypress', onKey);
  input.setRawMode(true);
  input.resume();
  output.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  draw();
  gravityTimer = setInterval(() => {
    if (stepGravity(game)) draw();
  }, GRAVITY_MS);
}
