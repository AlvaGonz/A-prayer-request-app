import { describe, it, expect, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  H1,
  SITE_URL,
  buildFallbackHtml,
  buildTrustPage,
  escapeHtml,
  fetchRequests,
  injectFallback,
} from '../../scripts/prerender.mjs';
import { LEGAL_NOTE, TRUST_ROUTES } from '../lib/trustRoutes.js';

const BUILT_HTML = `<!doctype html><html lang="es"><head>
  <title>Muro de Oración Comunitario | Prayer Board</title>
  <meta name="description"
    content="Home description" />
  <meta property="og:title" content="Home title" />
  <meta property="og:description"
    content="Home description" />
  <meta property="og:url" content="${SITE_URL}/" />
  <meta name="twitter:title" content="Home title" />
  <meta name="twitter:description" content="Home description" />
  <meta name="twitter:url" content="${SITE_URL}/" />
  <link rel="canonical" href="${SITE_URL}/" />
  <link rel="stylesheet" href="/assets/index-abc.css" />
</head><body><div id="root"></div><script type="module" src="/assets/index-abc.js"></script></body></html>`;

const request = (body) => ({
  id: '1',
  body,
  createdAt: '2026-08-16T06:48:01.645Z',
  prayedCount: 2,
  commentCount: 0,
});

describe('build-time prerender fallback', () => {
  it('escapes request text and omits author identity', () => {
    const html = buildFallbackHtml([{ ...request('<script>alert(1)</script>'), authorName: 'Ana' }]);

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('Ana');
    expect(html).not.toContain('Anónimo');
    expect(html).toContain('2 oraciones');
    expect(html).toContain('0 comentarios');
  });

  it('always injects the H1 and intro when the API returns nothing', () => {
    const fallback = buildFallbackHtml([]);

    expect(fallback).toContain(H1);
    expect(fallback).not.toContain('prayer-card');
    expect(fallback).not.toContain('feed-end-message');
  });

  it('exposes the trust links without JavaScript', () => {
    const fallback = buildFallbackHtml([]);

    for (const entry of Object.values(TRUST_ROUTES)) {
      expect(fallback).toContain(`<a href="${entry.path}">`);
    }
    expect(fallback).toContain('<nav class="site-footer-links"');
  });

  it('replaces the empty root in the built HTML', () => {
    const out = injectFallback('<body><div id="root"></div></body>', buildFallbackHtml([]));

    expect(out).toContain('<div id="root">');
    expect(out).not.toContain('<div id="root"></div>');
  });

  it('does not expand $ replacement patterns from a prayer body', () => {
    const body = "$' $& $` $$";
    const out = injectFallback(
      BUILT_HTML,
      buildFallbackHtml([request(body)]),
      { requests: [request(body)], pagination: { page: 1, totalPages: 1 } }
    );

    expect(out.match(/<script type="module"/g)).toHaveLength(1);
    expect(out.match(/<\/body>/g)).toHaveLength(1);
    expect(out.match(/id="root"/g)).toHaveLength(1);
    expect(out).toContain(body);
  });

  it('keeps the snapshot JSON from closing its own script element', () => {
    const body = '</script><script>alert(1)</script>';
    const out = injectFallback(BUILT_HTML, buildFallbackHtml([]), {
      requests: [request(body)],
      pagination: { page: 1, totalPages: 1 },
    });

    expect(out).toContain('id="prayer-prerender"');
    expect(out).toContain('\\u003c/script>');
    expect(out).not.toContain('</script><script>alert(1)');
    expect(out.match(/<script type="module"/g)).toHaveLength(1);
  });

  it('escapes every HTML-significant character', () => {
    expect(escapeHtml(`a&<>"'`)).toBe('a&amp;&lt;&gt;&quot;&#39;');
  });
});

describe('prerender API fetch', () => {
  it('retries a failing request and then reports the failure', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('cold start'));
    const warn = vi.fn();

    await expect(
      fetchRequests({ fetchImpl, attempts: 2, timeoutMs: 20, warn })
    ).rejects.toThrow('cold start');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('gives up on a hanging request instead of blocking the build', async () => {
    const fetchImpl = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason));
        })
    );

    await expect(
      fetchRequests({ fetchImpl, attempts: 1, timeoutMs: 5, warn: () => {} })
    ).rejects.toBeTruthy();
  });

  it('returns the page and its pagination on success', async () => {
    const page = { requests: [request('Ora por nosotros')], pagination: { page: 1, totalPages: 3 } };
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => page });

    await expect(fetchRequests({ fetchImpl, attempts: 1 })).resolves.toEqual(page);
  });
});

describe('trust route static pages', () => {
  it('rewrites head and root for every trust route', () => {
    for (const entry of Object.values(TRUST_ROUTES)) {
      const page = buildTrustPage(BUILT_HTML, entry);

      expect(page).toContain(`<title>${entry.title}</title>`);
      expect(page).toContain(`<link rel="canonical" href="${SITE_URL}${entry.path}" />`);
      expect(page).toContain(`<meta property="og:url" content="${SITE_URL}${entry.path}" />`);
      expect(page).toContain(`<meta name="twitter:url" content="${SITE_URL}${entry.path}" />`);
      expect(page).toContain(escapeHtml(entry.heading));
      expect(page).toContain(LEGAL_NOTE);
      expect(page).toContain('/assets/index-abc.js');
      expect(page).not.toContain('id="prayer-prerender"');
    }
  });

  it('writes dist/about/index.html with the /about canonical after a build', () => {
    const file = path.resolve('dist/about/index.html');
    if (!existsSync(file)) return; // build output is generated by npm run build

    const html = readFileSync(file, 'utf8');
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/about" />`);
    expect(html).toContain(TRUST_ROUTES.about.heading);
    expect(html).toContain(LEGAL_NOTE);
  });
});
