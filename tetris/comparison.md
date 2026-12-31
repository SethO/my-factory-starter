Homework 002 · Runtime correctness · 31 December 2026

# Validation added a repair loop. The new game starts.

Two generations from the same seed, preserved side by side. The first crashes at startup despite passing its unit tests. The second starts in a terminal and has a recorded validation-driven test repair.

Generation 001 · no validation

## Startup fails

`ReferenceError: Cannot access 'readline' before initialization`

Three unit tests pass. They exercise game functions without starting the interactive program.

[Startup error](comparison-evidence/generation-001-start.txt) · [Test results](comparison-evidence/generation-001-tests.txt) · [Original plan](tetris-001/.factory/plan.md)

Generation 002 · runtime validation

## Terminal launch passes

Eight tests pass. An independent 80×24 pseudo-terminal check renders the game, sends movement, rotation, drop, pause, resume and restart inputs, then quits successfully.

[Terminal check](comparison-evidence/generation-002-terminal.json) · [Test results](comparison-evidence/generation-002-tests.txt) · [Validated plan](tetris-002/.factory/plan.md)

## What can be attributed to validation?

| Observed change | Evidence | Conclusion |
| --- | --- | --- |
| Added eight tests to the new generation | The validator explicitly rejected an attempt because `npm test` discovered zero tests. The next doer response added eight tests; the validator then accepted the work. The plan records this repair as a subtask. | **Directly supported.** Validation prompted this addition within generation 002. Generation 001 already had three tests. |
| Width cap for long sidebar values and regression coverage | The plan labels this as a validation finding and the code caps labels to the available width. The captured validator responses do not contain a matching rejection. | **Partial attribution.** The change exists and is recorded, but the transcript does not establish that the validator requested it. |
| No `readline` startup crash | Generation 001 initializes its local binding after using it. Generation 002 imports `emitKeypressEvents` before execution and starts successfully. | **Working outcome, not a demonstrated repair.** The fresh build avoided the old defect before its first validation. It does not prove the validator corrected that exact bug. |
| Separate modules, restart, level-based gravity, alternate controls and terminal sizing | Present in generation 002's source; absent or different in generation 001. | **Generation differences.** No recorded finding establishes validation as their cause. |

The seed is shared, but these were separate agent builds. Model outputs can differ without validation. There are recorded findings here; only the zero-test finding has an explicit rejection-and-repair trail in the captured run output.

## Behavior and implementation

| Area | Generation 001 | Generation 002 |
| --- | --- | --- |
| Startup | Fails at `game.js:83` | Starts; clean quit restores cursor and terminal screen |
| Structure | One CommonJS game file | ES modules for game rules, rendering and terminal entry point |
| Tests | 3 tests for board creation, bounds and line clearing | 8 tests, including non-TTY startup, controls/state, drops, scoring and rendering |
| Display | Code targets 24 rows; runtime cannot be evaluated because startup fails | 23-row renderer; tests cover height and width; too-small terminal message |
| Controls | Arrows, Space, P, Q | Arrows / WASD, Space, P, R, Q |

## New generation preview

This is a finite, non-interactive render from the actual program. Interactive behavior was checked separately in a pseudo-terminal.

```text
+--------------------+
|      JJ            |  T E T R I S
|      JJJJJJ        |  ----------
|                    |  Score: 0
|                    |  Lines: 0
|                    |  Level: 1
|                    |  Playing
|                    |
|                    |  Move: arrows / A D
|                    |  Rotate: Up / W
|                    |  Soft drop: Down / S
|                    |  Hard drop: Space
|                    |  Quit: Q / Ctrl-C
|                    |  Pause: P | Restart: R
|                    |
|                    |
|                    |
|                    |
|                    |
|                    |
|                    |
+--------------------+
Fill a row to clear it. Good luck!

```

## Try it

```text
npm --prefix tetris/tetris-002 start
npm --prefix tetris/tetris-002 test
```

Use a terminal at least 50 columns wide and 23 rows tall. The original is preserved at `tetris/tetris-001`; launching it still demonstrates the known startup failure.

### Limits of this comparison

The terminal smoke check confirms rendering, input acceptance, clean exit and terminal restoration. It is not a human playtest or proof of every control's effect. The test suite covers additional game behavior, but validation remains fallible.

The plan's parent tasks were closed in a different order from their listing. All four parent tasks are now checked; a checked plan alone is not evidence of runtime correctness.

[Captured factory output](comparison-evidence/factory-run.txt) · [Plain text preview](comparison-evidence/generation-002-preview.txt)

Built from repository source, recorded plan findings, factory output and independent local checks. No edits were made to generation 001.
