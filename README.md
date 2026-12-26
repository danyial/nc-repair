# NC Repair

Finds and repairs linking moves that cut through copper in NC files exported by MakeraStudio for the Makera Z1.

When MakeraStudio clears copper, it mills nested rings and connects them with short linking moves. Some of
these moves stay at milling depth and run straight across traces or pads. NC Repair shows each of them and
takes it out of the file.

![Before: eight parallel traces, each sliced lengthwise by a red mark. After: all traces intact.](docs/before-after.png)

![Before: a red mark cuts through a trace right where it meets its pad. After: the connection is intact.](docs/before-after-2.png)

*Two spots from a real MakeraStudio export. Red: copper that the linking moves would mill away.*

It is a single HTML file. It runs in your browser, works offline and does not upload anything.

> **Use at your own risk.** This is an unofficial tool, not affiliated with Makera. It changes the file that
> controls your machine. Check the repaired file in the preview and in your own simulator before you run it,
> and stay at the machine. There is no warranty, and nobody but you is liable for damaged boards, tools or machines.

## Usage

![NC Repair with a real board, 12 errors found: the preview compares before and after, the list on the right shows each error with a repair checkbox.](docs/screenshot.png)

1. Open <https://danyial.github.io/nc-repair/>, or download `nc-repair.html` and open it in a current desktop browser.
2. Drop your NC file onto the page, or click **Choose file**.
3. Go through the list. Red marks copper that would be milled away by mistake. **Compare** shows before and
   after side by side, and each entry shows the exact lines that change.
4. Clear **repair** on anything you want to leave as it is.
5. Click **Save repaired NC file**. The tool checks the result again first and saves it as a new file ending in
   `_repaired`. Your original is not touched.

**Cut width** is the width of the milled track at the copper surface. The default is the tip diameter from the file.
A V-bit cuts wider the deeper it goes, so enter the real width if you know it.

## What it changes

- A linking move in the middle of a path becomes: lift, rapid move, plunge. The next line gets its feed rate
  back if needed.
- A return move at the end of a path is removed, or replaced by a lift and a rapid move if later lines depend
  on its position.

Everything else stays the same byte for byte, including line endings and encoding.

Spots below 0.005 mm² are listed as borderline and are not repaired unless you select them.

## Limits

- Made for and tested with MakeraStudio files for the Makera Z1. Other NC files may open, but are untested.
- Not supported: relative coordinates (G91), inches (G20), arcs outside the XY plane (G18/G19), arcs given by
  radius (R) and drilling cycles (G81–G89). The tool shows a warning and disables saving.
- Holes are displayed but not checked.
- It only looks for linking moves that cut copper. It does not check depths, feeds, clamps, tool choice or whether
  the board matches your design.
- Detection is based on geometry and can miss a move or flag a harmless one. "No errors found" is not a guarantee.
- Repeated solder mask passes at the same depth are intentional and are left alone.

## Development

The tool has no build step. The tests need Node.js:

```sh
npm install
npx playwright install chromium
npm test
```

Tests with real NC files are skipped if the files are not there.

## License

[MIT](LICENSE)
