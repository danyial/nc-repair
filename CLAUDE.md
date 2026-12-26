# NC Repair

`nc-repair.html` is the whole product: one HTML file, no dependencies, no build step. It finds linking
moves in MakeraStudio NC files (Makera Z1) that run at milling depth through copper, and removes them or
replaces them with lift + plunge.

Everything in this repository is in English: UI, README, code comments, commit messages.

## Rules

- One HTML file that works offline. No uploads, no external scripts, fonts or styles.
- Apart from the repairs, the NC file stays identical byte for byte, including line endings and encoding.
  The file is read as Latin-1 (one char per byte) for this reason; `utf()` is only for display.
- G2/G3 (arc fitting) swallows ring corner points. Detection must never rely only on rings that close exactly.
- Identical solder mask passes at the same depth are intentional. Never report or remove them.
- Holes are displayed but not checked.
- A wrong repair can ruin a board or break a tool. If in doubt, warn or lift; never delete.
- NC files are private and git-ignored. Do not commit them or copy parts of them into tests.

## How the script works

1. `parseNC`: lines to toolpaths (`tps`), each with `polys` (continuous moves below Z0) and `holes`.
2. `markLinks`: marks linking moves in a poly. 1 = ring closes exactly, 2 = final move back to the start,
   3 = ring closes only roughly (arc fitting).
3. `analyse`: keeps links that cross other paths and rasters the area only they remove.
   `MAJOR` (0.005 mm²) is an error, `MINOR` a borderline case that is not repaired by default.
   `t.odd` is a safety net: unexplained crossings are shown as a warning.
4. `patch` / `buildText`: build the change per error and the output text.
5. `update`: parses the output again and disables saving if the error count is not as expected.

## Tests

`npm install`, `npx playwright install chromium`, `npm test`

- `tests/repair.spec.js`: synthetic files from `tests/fixtures.js`, runs everywhere.
- `tests/samples.spec.js`: real exports in the repository root, skipped if they are missing.
- `repair()` in `tests/helpers.js` checks the invariants with its own NC interpreter. Use it for every new case.
