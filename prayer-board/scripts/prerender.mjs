import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { LEGAL_NOTE, TRUST_ROUTES } from '../src/lib/trustRoutes.js';

export const H1 = 'Muro de oración comunitario';
export const INTRO =
  'Comparte tu petición de oración, de forma anónima si lo prefieres, y ora por los demás.';

export const SITE_URL = 'https://prayer-board-virid.vercel.app';
const API_ORIGIN = 'https://prayer-board-api.onrender.com';
export const HEALTH_URL = `${API_ORIGIN}/api/health`;
export const REQUESTS_URL = `${API_ORIGIN}/api/requests?page=1&limit=20&status=open`;

const INDEX_PATH = path.resolve('dist/index.html');
const MAX_REQUESTS = 8;
// A cold Render instance can need ~30s to answer its first request; warm the health
// endpoint first, then spend at most ~15s more on the snapshot: ~45s total.
const HEALTH_TIMEOUT_MS = 30000;
const REQUEST_BUDGET_MS = 15000;
const REQUEST_TIMEOUT_MS = 15000;
const REQUEST_ATTEMPTS = 2;

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-DO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function countLabel(count, singular, plural) {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

// Author identity is deliberately omitted: the static page must not expose a name
// the wall view does not need for its first paint.
function renderCard(request) {
  const body = escapeHtml(request.body.trim());
  const createdAt = escapeHtml(request.createdAt ?? '');
  const date = formatDate(request.createdAt);
  const prayedCount = Number(request.prayedCount) || 0;
  const commentCount = Number(request.commentCount) || 0;

  return `
        <article class="prayer-card">
          <header class="prayer-card-header">
            <div class="prayer-card-meta">
              <time class="time-ago" datetime="${createdAt}">${escapeHtml(date)}</time>
            </div>
          </header>
          <div class="prayer-card-body">
            <p class="prayer-text">${body}</p>
          </div>
          <footer class="prayer-card-footer">
            <div class="prayer-card-actions-left">
              <span class="prerender-count">${escapeHtml(countLabel(prayedCount, 'oración', 'oraciones'))} · ${escapeHtml(countLabel(commentCount, 'comentario', 'comentarios'))}</span>
            </div>
          </footer>
        </article>`;
}

export function renderSiteFooter() {
  const links = Object.values(TRUST_ROUTES)
    .map((entry) => `<a href="${entry.path}">${escapeHtml(entry.label)}</a>`)
    .join('\n        ');

  return `
  <footer class="site-footer">
    <div class="site-footer-inner">
      <nav class="site-footer-links" aria-label="Enlaces del sitio">
        ${links}
      </nav>
      <p class="site-footer-note">Prayer Board · Adrian Alexander Alvarez Gonzalez</p>
    </div>
  </footer>`;
}

export function buildFallbackHtml(requests = []) {
  const cards = requests
    .filter((request) => request && typeof request.body === 'string' && request.body.trim())
    .slice(0, MAX_REQUESTS)
    .map(renderCard)
    .join('');

  const feedEnd = cards
    ? `
      <div class="feed-end-message seo-prerender-feed-end">
        <span class="feed-end-divider"></span>
        <p>Estas son las peticiones más recientes. Entra para ver el muro completo.</p>
        <span class="feed-end-divider"></span>
      </div>`
    : '';

  return `
  <header class="app-header">
    <div class="header-container">
      <a class="header-logo" href="/">
        <img src="/icons/logo-76.png" alt="" class="logo-icon" width="30" height="30" />
        <span class="logo-text">Muro de Oración</span>
      </a>
      <div class="header-actions">
        <div class="auth-buttons">
          <a class="btn btn--quiet" href="/login">Iniciar Sesión</a>
          <a class="btn btn--secondary" href="/register">Registrarse</a>
        </div>
      </div>
    </div>
  </header>
  <main class="wall-content">
    <div class="wall-header">
      <div class="wall-intro">
        <h1 class="wall-title">${escapeHtml(H1)}</h1>
        <p class="wall-subtitle">${escapeHtml(INTRO)}</p>
      </div>
    </div>
    <div class="requests-container">
      <div class="prerender-grid">${cards}
      </div>${feedEnd}
    </div>
  </main>${renderSiteFooter()}`;
}

export function buildTrustFallbackHtml(entry) {
  return `
  <main class="trust-content">
    <header class="trust-header">
      <p class="trust-eyebrow">Prayer Board</p>
      <h1 class="trust-title">${escapeHtml(entry.heading)}</h1>
      <p class="trust-legal-note">${escapeHtml(LEGAL_NOTE)}</p>
    </header>
    <div class="trust-body">
      <p>${escapeHtml(entry.intro)}</p>
    </div>
  </main>${renderSiteFooter()}`;
}

function snapshotScript(snapshot) {
  if (!snapshot) return '';
  // `<` is escaped so a prayer body can never close the script element.
  const json = JSON.stringify(snapshot).replace(/</g, '\\u003c');
  return `<script type="application/json" id="prayer-prerender">${json}</script>`;
}

export function injectFallback(html, fallback, snapshot = null) {
  const marker = '<div id="root"></div>';
  if (!html.includes(marker)) {
    throw new Error('dist/index.html has no empty #root to inject into');
  }
  // The replacer runs as a function so `$&`, `$'` and `` $` `` in a prayer body are
  // copied literally instead of being expanded as replacement patterns.
  return html.replace(marker, () => `<div id="root">${fallback}</div>${snapshotScript(snapshot)}`);
}

function swap(html, pattern, replacement) {
  if (!pattern.test(html)) {
    throw new Error(`[prerender] head pattern not found: ${pattern}`);
  }
  return html.replace(pattern, replacement);
}

function setMeta(html, attr, key, content) {
  const pattern = new RegExp(`(<meta ${attr}="${key}"\\s+content=")[^"]*(")`);
  return swap(html, pattern, (_match, head, tail) => `${head}${escapeHtml(content)}${tail}`);
}

export function buildTrustPage(html, entry) {
  const url = `${SITE_URL}${entry.path}`;
  let page = swap(html, /<title>[^<]*<\/title>/, () => `<title>${escapeHtml(entry.title)}</title>`);
  page = setMeta(page, 'name', 'description', entry.description);
  page = setMeta(page, 'property', 'og:title', entry.title);
  page = setMeta(page, 'property', 'og:description', entry.description);
  page = setMeta(page, 'property', 'og:url', url);
  page = setMeta(page, 'name', 'twitter:title', entry.title);
  page = setMeta(page, 'name', 'twitter:description', entry.description);
  page = setMeta(page, 'name', 'twitter:url', url);
  page = swap(
    page,
    /(<link rel="canonical" href=")[^"]*(")/,
    (_match, head, tail) => `${head}${url}${tail}`
  );
  return injectFallback(page, buildTrustFallbackHtml(entry));
}

export async function warmApi({
  fetchImpl = fetch,
  timeoutMs = HEALTH_TIMEOUT_MS,
  warn = console.warn,
} = {}) {
  try {
    const response = await fetchImpl(HEALTH_URL, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      warn(`[prerender] health check answered ${response.status}; continuing.`);
    }
  } catch (error) {
    warn(`[prerender] health check failed (${error.message}); continuing.`);
  }
}

export async function fetchRequests({
  fetchImpl = fetch,
  attempts = REQUEST_ATTEMPTS,
  timeoutMs = REQUEST_TIMEOUT_MS,
  budgetMs = REQUEST_BUDGET_MS,
  warn = console.warn,
} = {}) {
  const deadline = Date.now() + budgetMs;
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    try {
      const response = await fetchImpl(REQUESTS_URL, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(Math.min(timeoutMs, remaining)),
      });
      if (!response.ok) {
        throw new Error(`API responded ${response.status}`);
      }
      const data = await response.json();
      if (!Array.isArray(data.requests)) {
        throw new Error('API response has no requests array');
      }
      return { requests: data.requests, pagination: data.pagination };
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        warn(`[prerender] request attempt ${attempt} failed (${error.message}); retrying.`);
      }
    }
  }
  throw lastError ?? new Error('Prerender request budget exhausted');
}

async function writeTrustPages(html) {
  for (const entry of Object.values(TRUST_ROUTES)) {
    const dir = path.resolve('dist', entry.path.replace(/^\//, ''));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), buildTrustPage(html, entry));
  }
  console.log(`[prerender] wrote ${Object.keys(TRUST_ROUTES).length} trust page(s)`);
}

async function run() {
  const html = await readFile(INDEX_PATH, 'utf8');

  await warmApi();

  let requests = [];
  let pagination;
  try {
    const page = await fetchRequests();
    requests = page.requests;
    pagination = page.pagination;
  } catch (error) {
    console.warn(`[prerender] API unavailable (${error.message}); injecting intro only.`);
  }

  const fallback = buildFallbackHtml(requests);
  const snapshot = requests.length ? { requests, pagination } : null;
  await writeFile(INDEX_PATH, injectFallback(html, fallback, snapshot));

  const cardCount = requests
    .filter((request) => request && typeof request.body === 'string' && request.body.trim())
    .slice(0, MAX_REQUESTS).length;
  if (cardCount === 0) {
    console.warn('[prerender] WARNING: 0 cards injected; the wall is serving the intro only.');
  } else {
    console.log(`[prerender] injected ${cardCount} prayer card(s)`);
  }

  await writeTrustPages(html);
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  run().catch((error) => {
    console.error('[prerender] failed:', error);
    process.exitCode = 1;
  });
}
