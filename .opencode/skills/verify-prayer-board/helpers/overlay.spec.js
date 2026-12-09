const { createRequire } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');

const appDir = process.env.PRAYER_BOARD_DIR || process.cwd();
const requireFromApp = createRequire(path.join(appDir, 'package.json'));
const { test, expect } = requireFromApp('@playwright/test');

const evidenceDir = process.env.VERIFY_EVIDENCE_DIR;
if (!evidenceDir) {
  throw new Error('VERIFY_EVIDENCE_DIR is required; point it at the launch evidence directory.');
}

const FEATURE_ID = 'overlays';
const ADMIN = { id: 'admin-1', displayName: 'Administradora de Prueba', email: 'admin@example.com', role: 'admin' };

const prayer = {
  id: 'req-overlay-1',
  body: 'Oración de prueba para comprobar que los diálogos y el asistente caben en la pantalla.',
  authorName: 'María de los Ángeles Fernández Rodríguez',
  isAnonymous: false,
  prayedCount: 2,
  commentCount: 1,
  status: 'open',
  createdAt: new Date('2026-12-01T10:00:00Z').toISOString(),
};

const comment = {
  id: 'comment-1',
  body: 'Un comentario de prueba.',
  authorName: 'María de los Ángeles Fernández Rodríguez',
  authorId: 'guest-1',
  createdAt: new Date('2026-12-01T11:00:00Z').toISOString(),
  canEdit: true,
};

const VIEWPORTS = [
  { width: 320, height: 480 },
  { width: 375, height: 568 },
  { width: 768, height: 900 },
  { width: 568, height: 320 },
  { width: 640, height: 360 },
];

const expectInsideViewport = async (locator, viewport, label) => {
  const box = await locator.boundingBox();
  expect(box, `${label} has no box`).not.toBeNull();
  expect(box.x, `${label} left`).toBeGreaterThanOrEqual(-0.5);
  expect(box.y, `${label} top`).toBeGreaterThanOrEqual(-0.5);
  expect(box.x + box.width, `${label} right`).toBeLessThanOrEqual(viewport.width + 0.5);
  expect(box.y + box.height, `${label} bottom`).toBeLessThanOrEqual(viewport.height + 0.5);
};

// Signed-in admin, one prayer and one editable comment, all served from the
// route layer: the geometry is what is under test, not the live data.
const preparePage = async (page) => {
  await page.addInitScript((user) => {
    localStorage.setItem('prayerBoard_token', 'overlay-proof-token');
    localStorage.setItem('prayerBoard_user', JSON.stringify(user));
    localStorage.setItem('prayerBoard_language', 'es');
  }, ADMIN);

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const json = (body) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });

    if (url.pathname === '/api/auth/me') return json({ user: ADMIN });
    if (url.pathname === '/api/requests') {
      return json({
        requests: [prayer],
        pagination: { page: 1, totalPages: 1, totalCount: 1, limit: 20 },
      });
    }
    if (/^\/api\/requests\/[^/]+\/comments$/.test(url.pathname)) {
      return json({ comments: [comment] });
    }
    return json({});
  });

  await page.goto('/');
  await expect(page.locator('article.prayer-card').first()).toBeVisible();
};

test(`[${FEATURE_ID}] dialogs and wizard stay inside the viewport`, async ({ page }) => {
  await preparePage(page);

  const results = [];

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    const suffix = `${viewport.width}x${viewport.height}`;

    // Comment-delete alert dialog (no motion wrapper).
    await page.locator('.ripple-comment-button').first().click();
    await page.locator('.comment-delete-btn').first().click();
    const commentDialog = page.locator('.alert-dialog-content');
    await expect(commentDialog).toBeVisible();
    await expectInsideViewport(commentDialog, viewport, `comment dialog ${suffix}`);
    await page.screenshot({ path: path.join(evidenceDir, `overlay-comment-${suffix}.png`) });
    results.push({ surface: 'comment-delete', viewport: suffix, box: await commentDialog.boundingBox() });
    await page.keyboard.press('Escape');
    await expect(page.locator('.alert-dialog-content')).toHaveCount(0);
    await page.locator('.close-comments').first().click();

    // Moderation alert dialog (admin session, no motion wrapper).
    await page.locator('.action-btn.hide').first().click();
    const moderationDialog = page.locator('.alert-dialog-content');
    await expect(moderationDialog).toBeVisible();
    await expectInsideViewport(moderationDialog, viewport, `moderation dialog ${suffix}`);
    await page.screenshot({ path: path.join(evidenceDir, `overlay-moderation-${suffix}.png`) });
    results.push({ surface: 'moderation', viewport: suffix, box: await moderationDialog.boundingBox() });
    await page.keyboard.press('Escape');
    await expect(page.locator('.alert-dialog-content')).toHaveCount(0);

    // New-request wizard: step content scrolls, footer and submit stay reachable.
    await page.locator('.new-request-btn').first().click();
    await page.locator('#prayer-body').fill('Una oración de prueba con más de diez caracteres.');
    await page.locator('.wizard-footer .btn--secondary').click();
    await page.locator('.wizard-footer .btn--secondary').click();
    const submit = page.locator('.submit-prayer-btn');
    await expect(submit).toBeVisible();
    await expectInsideViewport(submit, viewport, `wizard submit ${suffix}`);
    await page.screenshot({ path: path.join(evidenceDir, `overlay-wizard-${suffix}.png`) });
    results.push({ surface: 'wizard-submit', viewport: suffix, box: await submit.boundingBox() });
    // The wizard asks before discarding a draft; accept so Escape can close it.
    page.once('dialog', (dialog) => dialog.accept());
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal-content')).toHaveCount(0);
  }

  fs.writeFileSync(
    path.join(evidenceDir, 'overlay-proof.json'),
    JSON.stringify({ featureId: FEATURE_ID, provedAt: new Date().toISOString(), results }, null, 2),
    'utf8'
  );
});

test(`[${FEATURE_ID}] 320px keeps fields at 16px and one rendered icon stroke`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await preparePage(page);

  await page.locator('.ripple-comment-button').first().click();
  const fieldSize = await page.locator('.comment-input-row textarea').first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(fieldSize).toBeGreaterThanOrEqual(16);

  const icon = await page.evaluate(() => {
    const svg = document.querySelector('svg.lucide');
    const shape = svg.querySelector('path, line, circle');
    return {
      strokeWidth: getComputedStyle(svg).strokeWidth,
      vectorEffect: getComputedStyle(shape).vectorEffect,
    };
  });
  expect(icon.strokeWidth).toBe('1.75px');
  expect(icon.vectorEffect).toBe('non-scaling-stroke');

  fs.writeFileSync(
    path.join(evidenceDir, 'overlay-typography-proof.json'),
    JSON.stringify({ featureId: FEATURE_ID, viewport: '320x480', fieldSize, icon }, null, 2),
    'utf8'
  );
});
