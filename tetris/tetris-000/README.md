# Terminal Tetris

Requires Node.js 18 or newer. Start with:

```sh
npm start
```

The current version shows a 23-row game screen with a 10-by-20 board
and an active T tetromino. Move with Left/Right arrows or A/D; quit with Q
or Ctrl-C. Movement stops at the board edges. Gravity is not implemented yet.
All seven tetromino shapes are defined and supported by the renderer.

Interactive play uses raw input and an alternate screen, restoring terminal
settings and the cursor on exit. When input or output is redirected, it prints
a plain-text preview and exits instead.

Run tests with `npm test`.
