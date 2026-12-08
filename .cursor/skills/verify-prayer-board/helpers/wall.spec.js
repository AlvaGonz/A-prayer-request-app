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

const FEATURE_ID = 'prayer-wall';

test(`[${FEATURE_ID}] wall lists open requests and paginates to the end`, async ({ page }) => {
  const consoleErrors = [];
  const pageErrors = [];
  const apiResponses = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', async (res) => {
    const url = res.url();
    if (!url.includes('/api/requests?') || res.request().method() !== 'GET') return;
    let pagination = null;
    try {
      const body = await res.json();
      pagination = body?.pagination ?? null;
    } catch { /* response body is not required for the network log */ }
    apiResponses.push({ url, status: res.status(), pagination });
  });

    const page1Response = page.waitForResponse(
    (res) => res.url().includes('/api/requests?')
      && res.url().includes('page=1')
      && res.request().method() === 'GET',
    { timeout: 60000 }
  );
  await page.goto('/');

  // The served default is Spanish; prove it rather than seeding a locale.
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  const page1 = await page1Response;
  expect(page1.status()).toBe(200);
  const page1Body = await page1.json();

  expect(page1Body.requests.length, 'page 1 returned no requests').toBeGreaterThan(0);
  const totalPages = page1Body.pagination.totalPages;
  const totalCount = page1Body.pagination.totalCount;
  // The CI gate runs against a shared live database: a sparse wall records an
  // explicit skip instead of turning the gate red. Local proof runs stay strict.
  const allowSparse = process.env.VERIFY_ALLOW_SPARSE === '1';
  const hasPage2 = totalPages >= 2;
  const paginationSkipped = hasPage2
    ? null
    : `live wall has ${totalCount} open request(s) at limit 20, so there is no page 2`;
  if (!hasPage2 && !allowSparse) {
    expect(
      totalPages,
      `Pagination precondition failed: ${paginationSkipped}. Seed >20 open requests or report this feature unverified.`
    ).toBeGreaterThanOrEqual(2);
  }

  // Identity and first-render state: a user sees the wall, its heading, and the open tab selected.
  await expect(page.locator('header .logo-text')).toHaveText('Muro de Oración');
  await expect(page.locator('h1')).toHaveText('Muro de oración comunitario');
  await expect(page.getByRole('tab', { name: 'Pendientes' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Respondidas' })).toBeVisible();

  const firstCard = page.locator('article.prayer-card').first();
  await expect(firstCard).toBeVisible();
  const firstBody = (await firstCard.locator('.prayer-text').first().innerText()).trim();
  const firstAuthor = (await firstCard.locator('.author-name').first().innerText()).trim();
  expect(firstBody.length).toBeGreaterThan(0);
  expect(firstAuthor.length).toBeGreaterThan(0);

  await page.screenshot({ path: path.join(evidenceDir, 'wall-initial.png') });

  // The user scrolls; the sentinel asks for page 2.
  let page2 = null;
  let page2Body = null;
  let feedEndText = null;
  if (hasPage2) {
  const page2Pending = page.waitForResponse(
    (res) => res.url().includes('/api/requests?')
      && res.url().includes('page=2')
      && res.request().method() === 'GET',
    { timeout: 60000 }
  ).then((res) => { page2 = res; }).catch(() => {});
  for (let i = 0; i < 15 && !page2; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
  }
  expect(page2, 'page 2 request never fired while scrolling the wall').not.toBeNull();
  await page2Pending;
  expect(page2.status()).toBe(200);
  page2Body = await page2.json();
  expect(page2Body.requests.length, 'page 2 returned no requests').toBeGreaterThan(0);

  // The resulting state: the end-of-feed message is the user-visible proof that pagination finished.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const feedEnd = page.locator('.feed-end-message');
  await expect(feedEnd).toBeVisible({ timeout: 20000 });
  feedEndText = (await feedEnd.innerText()).trim();
  expect(feedEndText).toContain('Has visto todas las oraciones');

  const aria = await page.locator('main.wall-content').ariaSnapshot();
  fs.writeFileSync(path.join(evidenceDir, 'wall-feed-end.aria.txt'), aria, 'utf8');
  await page.screenshot({ path: path.join(evidenceDir, 'wall-feed-end.png') });
  }

  // The user switches to Answered: either answered cards or the empty state is a valid result.
  const answeredResponse = page.waitForResponse(
    (res) => res.url().includes('/api/requests?')
      && res.url().includes('status=answered')
      && res.request().method() === 'GET',
    { timeout: 30000 }
  );
  await page.getByRole('tab', { name: 'Respondidas' }).click();
  const answered = await answeredResponse;
  expect(answered.status()).toBe(200);
  const answeredBody = await answered.json();
  await page.evaluate(() => window.scrollTo(0, 0));

  const answeredCards = page.locator('article.prayer-card.answered');
  const answeredState = answeredBody.requests.length > 0 ? 'cards' : 'empty';
  if (answeredState === 'cards') {
    await expect(answeredCards.first()).toBeVisible();
    await expect(answeredCards.first().locator('.status-badge.answered')).toBeVisible();
  } else {
    const empty = page.locator('.wall-content .empty-state');
    await expect(empty).toBeVisible();
    expect((await empty.innerText()).trim()).toContain('Aún no hay oraciones respondidas');
  }
  await page.screenshot({ path: path.join(evidenceDir, 'wall-answered.png') });

  // Back to Pending restores the open list (cached or refetched).
  await page.getByRole('tab', { name: 'Pendientes' }).click();
  await expect(page.locator('article.prayer-card').first()).toBeVisible();

  expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);

  const proof = {
    featureId: FEATURE_ID,
    entryPoint: '/',
    baseUrl: page.url(),
    provedAt: new Date().toISOString(),
    page1: {
      status: page1.status(),
      returned: page1Body.requests.length,
      pagination: page1Body.pagination,
    },
    page2: hasPage2
      ? {
        status: page2.status(),
        returned: page2Body.requests.length,
        pagination: page2Body.pagination,
      }
      : null,
    paginationSkipped,
    firstCard: { author: firstAuthor, body: firstBody },
    feedEndText,
    answeredFilter: {
      status: answered.status(),
      returned: answeredBody.requests.length,
      state: answeredState,
    },
    apiResponses,
    consoleErrors,
    pageErrors,
    artifacts: [
      'wall-initial.png',
      ...(hasPage2 ? ['wall-feed-end.png', 'wall-feed-end.aria.txt'] : []),
      'wall-answered.png',
      'wall-proof.json',
    ],
  };
  fs.writeFileSync(path.join(evidenceDir, 'wall-proof.json'), JSON.stringify(proof, null, 2), 'utf8');
});
