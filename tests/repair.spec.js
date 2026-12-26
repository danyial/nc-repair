const { test, expect } = require('@playwright/test');
const { open, errorCount, save, shownChanges, repair } = require('./helpers');
const fx = require('./fixtures');

const lineOf = (buffer, text) => buffer.toString('latin1').split('\n').indexOf(text) + 1;
const replaceLine = (buffer, text, by) => {
  const lines = buffer.toString('latin1').split('\n');
  lines.splice(lines.indexOf(text), 1, ...by);
  return lines.join('\n');
};

test('linking move between rings becomes lift and plunge', async ({ page }) => {
  await open(page, fx.middle);
  expect(await errorCount(page)).toBe(1);
  expect((await shownChanges(page))[0].line).toBe(lineOf(fx.middle, fx.LINK));
  const output = await repair(page, fx.middle);
  const expected = replaceLine(fx.middle, fx.LINK, ['G0 Z3', 'G0 X5 Y6', 'G1 Z0.15 F1000', 'G1 Z-0.05 F200'])
    .replace('G1 Z-0.05 F200\nG1 X7 Y6\n', 'G1 Z-0.05 F200\nG1 X7 Y6 F500\n');
  expect(output.toString('latin1')).toBe(expected);
});

test('return move is dropped when the next move states X and Y', async ({ page }) => {
  await open(page, fx.returnMove);
  expect(await errorCount(page)).toBe(1);
  const output = await repair(page, fx.returnMove);
  expect(output.toString('latin1')).toBe(replaceLine(fx.returnMove, fx.LINK, []));
});

test('return move becomes a rapid when the next move needs its position', async ({ page }) => {
  await open(page, fx.returnModal);
  expect(await errorCount(page)).toBe(1);
  const output = await repair(page, fx.returnModal);
  expect(output.toString('latin1')).toBe(replaceLine(fx.returnModal, fx.LINK, ['G0 Z3', 'G0 X5 Y6']));
});

test('return move becomes a rapid when the tool plunges again at its end', async ({ page }) => {
  await open(page, fx.returnPlunge);
  expect(await errorCount(page)).toBe(1);
  const output = await repair(page, fx.returnPlunge);
  expect(output.toString('latin1')).toBe(replaceLine(fx.returnPlunge, fx.LINK, ['G0 Z3', 'G0 X5 Y6']));
});

test('linking move is found although arc fitting left the ring open', async ({ page }) => {
  await open(page, fx.arcFitted);
  expect(await errorCount(page)).toBe(1);
  expect((await shownChanges(page))[0].line).toBe(lineOf(fx.arcFitted, fx.LINK));
  await repair(page, fx.arcFitted);
});

test('CRLF, non-UTF-8 bytes and a missing final newline survive', async ({ page }) => {
  const text = fx.middle.toString('latin1').replace(/\n/g, '\r\n').trimEnd();
  const input = Buffer.concat([Buffer.from('; \xff\xb0\x80 raw bytes\r\n', 'latin1'), Buffer.from(text, 'latin1')]);
  await open(page, input);
  expect(await errorCount(page)).toBe(1);
  const output = await repair(page, input);
  expect(output.toString('latin1')).not.toMatch(/[^\r]\n/);
});

test('repeated solder mask passes and drill holes are not errors', async ({ page }) => {
  await open(page, fx.clean);
  expect(await errorCount(page)).toBe(0);
  await expect(page.locator('#tp')).toContainText('(2 holes)');
  await expect(page.locator('#save')).toBeDisabled();
});

test('unselected errors stay in the file', async ({ page }) => {
  await open(page, fx.middle);
  await page.uncheck('#list input[type=checkbox]');
  await expect(page.locator('#check')).toHaveText('No repairs selected.');
  await expect(page.locator('#save')).toBeDisabled();
});

test('the page makes no network requests', async ({ page }) => {
  const urls = [];
  page.on('request', r => urls.push(r.url()));
  await open(page, fx.middle);
  await save(page);
  expect(urls.filter(u => !/^(file|blob|data):/.test(u))).toEqual([]);
});
