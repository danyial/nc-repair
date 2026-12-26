// Real MakeraStudio exports. They are not part of the repository, so these tests skip without them.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { open, errorCount, shownChanges, repair } = require('./helpers');

// Confirmed error lines (1-based) in the original files.
const SAMPLES = {
  'OpenRack_PDU_BOTTOM_134826.nc': [1875, 3164, 4593, 4839, 5039, 5127, 5288, 5639, 6363, 6698, 6965, 7376],
  'OpenRack_PDU_TOP_135931.nc': [5133, 5739, 6587, 15866],
};

for (const [name, lines] of Object.entries(SAMPLES)) {
  const file = path.join(__dirname, '..', name);
  test(`${name}: ${lines.length} errors, repair leaves 0 errors and changes nothing else`, async ({ page }) => {
    test.skip(!fs.existsSync(file), 'sample file not available');
    const input = fs.readFileSync(file);
    await open(page, input, name);
    await expect(page.locator('#warn')).toBeHidden();
    expect(await errorCount(page)).toBe(lines.length);
    expect((await shownChanges(page)).map(c => c.line).sort((a, b) => a - b)).toEqual(lines);
    await repair(page, input);
  });
}
