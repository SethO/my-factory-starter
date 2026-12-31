# Tetris implementation plan

- [x] Inspect the project and choose a terminal rendering/input approach that fits within 24 rows. The project is empty, so use Node.js built-ins (`readline` raw key input and ANSI cursor control) to avoid dependencies; render a 20×10 board plus compact status/controls within 24 rows.
- [x] Implement the Tetris board, pieces, movement, rotation, collision, locking, and line clearing.
- [x] Add scoring, controls, game-over handling, and a compact terminal display.
- [x] Add tests and verify the game with `npm test` and `node --check game.js`. `npm start` is configured in `package.json`.
