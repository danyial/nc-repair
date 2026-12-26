const { expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const TOOL = pathToFileURL(path.join(__dirname, '..', 'nc-repair.html')).href;

/** Load an NC file (Buffer) through the file input and wait for the analysis to settle. */
async function open(page, buffer, name = 'sample.nc') {
  await page.goto(TOOL);
  await page.setInputFiles('#file', { name, mimeType: 'text/plain', buffer });
  await page.waitForFunction(
    () => /Checked:|Warning:|No repairs selected/.test(document.querySelector('#check').textContent));
}

/** Number of errors shown in the headline. */
async function errorCount(page) {
  const text = await page.locator('#sh').textContent();
  return text === 'No errors found' ? 0 : Number(text.match(/^(\d+) errors? found$/)[1]);
}

/** Click "Save repaired NC file" and return the raw bytes. */
async function save(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
  return fs.readFileSync(await download.path());
}

/** The changes as displayed to the user: [{ line, removed, added }], line is 1-based. */
function shownChanges(page) {
  return page.locator('#list details').evaluateAll(nodes => nodes.map(d => {
    const rows = [...d.querySelectorAll('pre span')].map(s => s.textContent.trimEnd());
    return {
      line: Number(d.querySelector('summary').textContent.match(/line (\d+)/)[1]),
      rows,
    };
  }));
}

/**
 * Rebuild the expected output from the input bytes plus the displayed changes only.
 * Every byte outside these changes, including line endings, comes from the input.
 */
function applyShown(input, changes) {
  const lines = input.toString('latin1').split('\n');
  const out = lines.map(l => [l]);
  for (const { line, rows } of changes) {
    const cr = lines[line - 1].endsWith('\r') ? '\r' : '';
    const body = rows.slice(1); // rows[0] is the removed linking move
    const second = body.findIndex(r => r.startsWith('- ')); // feed rate restored on the next line
    const added = second < 0 ? body : body.slice(0, second);
    out[line - 1] = added.map(r => r.slice(2) + cr);
    if (second >= 0) out[line] = [body[second + 1].slice(2) + cr];
  }
  return Buffer.from(out.flat().join('\n'), 'latin1');
}

/** Minimal NC interpreter, independent of the one in the tool. */
function moves(buffer) {
  const list = [];
  let x = 0, y = 0, z = 0, g = 0, f = 0;
  buffer.toString('latin1').split('\n').forEach((raw, i) => {
    const s = raw.split(';')[0];
    if (/G28/.test(s)) return;
    const w = Object.fromEntries([...s.matchAll(/([XYZFIJ])([-\d.]+)/g)].map(m => [m[1], Number(m[2])]));
    const mode = s.match(/G([0-3])(?!\d)/);
    if (mode) g = Number(mode[1]);
    f = w.F ?? f;
    if (w.X === undefined && w.Y === undefined && w.Z === undefined) return;
    const to = { x: w.X ?? x, y: w.Y ?? y, z: w.Z ?? z };
    list.push({ line: i + 1, g, f, i: w.I, j: w.J, from: { x, y, z }, to });
    ({ x, y, z } = to);
  });
  return list;
}

/** Lateral moves below Z0, as comparable strings. */
const cuts = (buffer, skipLines = []) => moves(buffer)
  .filter(m => (m.from.z < 0 || m.to.z < 0) && (m.from.x !== m.to.x || m.from.y !== m.to.y))
  .filter(m => !skipLines.includes(m.line))
  .map(({ line, ...m }) => JSON.stringify(m));

/** Repair, then check the invariants that hold for every file. */
async function repair(page, input) {
  const changes = await shownChanges(page);
  const output = await save(page);
  expect(output.equals(applyShown(input, changes)), 'only the displayed changes differ').toBe(true);
  expect(cuts(output), 'all other cutting moves are unchanged').toEqual(cuts(input, changes.map(c => c.line)));
  expect(moves(output).filter(m => m.g === 0 && m.to.z < 0), 'no rapid at depth').toEqual([]);
  await open(page, output);
  expect(await errorCount(page)).toBe(0);
  return output;
}

module.exports = { open, errorCount, save, shownChanges, repair };
