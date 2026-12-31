# Plan

- [ ] Create a terminal game that starts with `npm start`.
  - [x] Add the runnable Node entry point, game/render modules, and npm start script.
- [x] Implement core Tetris gameplay: piece movement and rotation, collision, locking, line clearing, and scoring.
  - [x] Validation found `npm test` discovered zero tests and did not cover gameplay or runtime behavior; added automated tests for gameplay, rendering, and non-TTY startup.
- [ ] Render the board, score, controls, borders, and game-over state without exceeding 24 terminal rows.
- [ ] Verify the game can be started and played in a terminal, including the display-height constraint.
