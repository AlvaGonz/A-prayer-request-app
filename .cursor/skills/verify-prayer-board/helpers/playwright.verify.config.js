const { createRequire } = require('node:module');
const path = require('node:path');

const appDir = process.env.PRAYER_BOARD_DIR || process.cwd();
const requireFromApp = createRequire(path.join(appDir, 'package.json'));
const { defineConfig } = requireFromApp('@playwright/test');
const browser = require('./browser');

const evidenceDir = process.env.VERIFY_EVIDENCE_DIR;
if (!evidenceDir) {
  throw new Error('VERIFY_EVIDENCE_DIR is required; point it at the launch evidence directory.');
}

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: '*.spec.js',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120000,
  expect: { timeout: 15000 },
  reporter: [['list']],
  outputDir: path.join(evidenceDir, 'playwright-output'),
  use: {
    baseURL: process.env.VERIFY_BASE_URL || 'http://localhost:5173',
    serviceWorkers: 'block',
    launchOptions: browser.launchOptions,
    viewport: { width: 1280, height: 900 },
    actionTimeout: 15000,
    navigationTimeout: 30000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
});
