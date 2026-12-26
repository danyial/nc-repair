const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  use: { browserName: 'chromium', locale: 'en-US', acceptDownloads: true },
});
