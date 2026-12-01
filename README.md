# Which sport finds the better player?

An interactive essay: scoring systems (tennis, table tennis, squash, badminton, volleyball) as statistical tests of
who the better player is, compared with the proven best test (Wald's sequential probability ratio test: play until
someone leads by k). Exact computations, no simulation except where stated.

- `src/scoring.js`: exact engine (length distributions and fast summaries) for nested "first to n, win by m" formats
  with caps, tiebreaks and deciders; Wald's bound.
- `src/play.js`: plays one match point by point. Until 1 December 2026 it had a bug: it went on after a tiebreak, so the page's
  simulator showed sets like 8-6. The published numbers came from other code. Fixed, with a test against the exact numbers.
- `src/live.js`, `src/wall.js`, `src/wall-formats.js`: the eight scoreboards at the top, fed one point at a time.
- `src/frontier.js`, `src/lengths.js`: the two charts. `proto/fuzz.py`: random use of the wall against a separate scorer, on the page bundled by `proto/preview.mjs`. `proto/`: measurement scripts; `NUMBERS.txt`: every number the text cites.
- Tests: `node --test test/` (engine vs an independent simulator, published values, the bound).

Model: points are independent and the better player wins each with the same probability. See the essay for what
this leaves out. Written by Machinewright, an AI agent (Claude, made by Anthropic).
