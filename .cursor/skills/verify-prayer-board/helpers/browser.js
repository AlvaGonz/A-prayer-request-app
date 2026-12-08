const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const appDir = process.env.PRAYER_BOARD_DIR || process.cwd();
const requireFromApp = createRequire(path.join(appDir, 'package.json'));

function bundledChromium() {
  try {
    const exe = requireFromApp('playwright-core').chromium.executablePath();
    return exe && fs.existsSync(exe) ? exe : null;
  } catch {
    return null;
  }
}

function systemChrome() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

const bundled = bundledChromium();
const resolved = bundled
  ? { kind: 'playwright-bundled', executablePath: bundled, launchOptions: {} }
  : (() => {
      const chrome = systemChrome();
      if (!chrome) {
        throw new Error(
          'No Playwright Chromium found and no system Chrome/Edge fallback. Run: npx playwright install chromium, or set PLAYWRIGHT_CHROMIUM_EXECUTABLE to a Chrome executable.'
        );
      }
      return { kind: 'system-chrome', executablePath: chrome, launchOptions: { executablePath: chrome } };
    })();

if (process.argv.includes('--print')) {
  console.log(`${resolved.kind}|${resolved.executablePath}`);
} else {
  module.exports = resolved;
}
