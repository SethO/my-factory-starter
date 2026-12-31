# Plan

- [ ] Create a terminal game that starts with `npm start`.
  - [x] Add the runnable Node entry point, game/render modules, and npm start script.
- [x] Implement core Tetris gameplay: piece movement and rotation, collision, locking, line clearing, and scoring.
  - [x] Validation found `npm test` discovered zero tests and did not cover gameplay or runtime behavior; added automated tests for gameplay, rendering, and non-TTY startup.
- [x] Render the board, score, controls, borders, and game-over state without exceeding 24 terminal rows.
  - [x] Validation found long score/line values could make sidebar rows exceed the supported 50-column display; cap sidebar text to the available width and add regression coverage.
- [x] Verify the game can be started and played in a terminal, including the display-height constraint.
  - [x] Ran `npm test` (8 passing) and exercised `npm start` in an 80x24 pseudo-terminal with movement/rotation/drop input and clean quit; confirmed the TTY game rendered and exited successfully.
