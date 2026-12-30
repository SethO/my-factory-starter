import { createGame } from './game.js';
import { renderGame } from './render.js';

// Twenty board rows plus borders and a footer fit within 24 terminal rows.
process.stdout.write(`${renderGame(createGame())}\n`);
