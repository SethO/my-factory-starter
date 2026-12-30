# Terminal Tetris

Requires Node.js 18 or newer. Start with:

```sh
npm start
```

The game shows a 23-row screen with a 10-by-20 board, score, level, and controls.
Interactive play needs at least 50 columns by 23 rows. Smaller terminals show a
resize notice and suspend gravity and game controls (Q / Ctrl-C still quits).
Resizing back restores the board and resumes play unless you had paused it.
Move with Left/Right arrows or A/D, rotate clockwise with Up or W, soft drop
one row with Down or S, and hard drop with Space. Soft drop locks a piece when
blocked; hard drop lands and locks immediately. Quit with Q or Ctrl-C.
Rotation uses wall kicks and cannot overlap settled blocks.
Pieces fall automatically, lock on contact, and spawn from shuffled seven-piece
bags. All seven tetromino shapes are supported.

Press P to pause/resume; gravity and piece controls stop while paused. Press R
at any time to restart with an empty board and reset score, lines, and level.
A blocked spawn ends the game; press R to play again or Q to quit.

Completed rows clear together and the rows above fall into place. Clearing
1/2/3/4 rows earns 100/300/500/800 points times the current level. Every ten
cleared lines increases the level; gravity starts at 800 ms per row and becomes
20% faster per level, down to an 80 ms minimum.

Interactive play uses raw input and an alternate screen, restoring terminal
settings and the cursor on exit. When input or output is redirected, it prints
a plain-text preview and exits instead.

Run tests with `npm test`.
