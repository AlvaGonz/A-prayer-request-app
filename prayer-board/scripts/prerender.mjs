import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const H1 = 'Muro de oración comunitario';
export const INTRO =
  'Comparte tu petición de oración, de forma anónima si lo prefieres, y ora por los demás.';

const API_URL =
  'https://prayer-board-api.onrender.com/api/requests?page=1&limit=8&status=open';
const INDEX_PATH = path.resolve('dist/index.html');
const MAX_REQUESTS = 8;
const API_TIMEOUT_MS = 8000;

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

function renderCard(request) {
  const body = escapeHtml(request.body.trim());
  const createdAt = escapeHtml(request.createdAt ?? '');
  const date = formatDate(request.createdAt);
  const prayedCount = Number(request.prayedCount) || 0;
  const commentCount = Number(request.commentCount) || 0;

  return `
        <article class="prayer-card">
          <header class="prayer-card-header">
            <div class="prayer-card-author">
              <span class="author-name">Anónimo</span>
            </div>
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
  </main>`;
}

export function injectFallback(html, fallback) {
  const marker = '<div id="root"></div>';
  if (!html.includes(marker)) {
    throw new Error('dist/index.html has no empty #root to inject into');
  }
  return html.replace(marker, `<div id="root">${fallback}</div>`);
}

async function fetchRequests() {
  const response = await fetch(API_URL, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`API responded ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data.requests) ? data.requests : [];
}

async function run() {
  const html = await readFile(INDEX_PATH, 'utf8');

  let requests = [];
  try {
    requests = await fetchRequests();
  } catch (error) {
    console.warn(`[prerender] API unavailable (${error.message}); injecting intro only.`);
  }

  const fallback = buildFallbackHtml(requests);
  await writeFile(INDEX_PATH, injectFallback(html, fallback));
  const cardCount = requests
    .filter((request) => request && typeof request.body === 'string' && request.body.trim())
    .slice(0, MAX_REQUESTS).length;
  console.log(`[prerender] injected ${cardCount} prayer card(s)`);
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  run().catch((error) => {
    console.error('[prerender] failed:', error);
    process.exitCode = 1;
  });
}
