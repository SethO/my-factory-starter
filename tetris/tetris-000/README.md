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

## Tests and smoke checks

Run `npm test`. The suite covers movement, rotation and kicks, locking, drops,
line clearing, scoring, level progression, blocked spawns, pause, restart, and
screen dimensions. It also launches `npm start` with redirected output and in a
pseudo-terminal to check keyboard controls, timed gravity, pause/resume, restart,
and terminal restoration after Q, Ctrl-C, SIGINT, SIGTERM, and SIGHUP.
The pseudo-terminal test requires POSIX and Python 3 (no packages); it is skipped
on Windows or when Python 3 is unavailable. All other tests need only Node.js.

For a manual smoke check, run `npm start` in a terminal at least 50×23. Try both
arrow and letter controls, Space, P (wait to confirm gravity stops), P again,
and R. Quit with Q and repeat using Ctrl-C: the original screen, cursor, and
normal echoed input should return. Shrink the terminal to see the resize notice,
then enlarge it to resume. `npm start --silent > preview.txt` should exit on its
own and produce a plain 23-line screen with no escape codes.
