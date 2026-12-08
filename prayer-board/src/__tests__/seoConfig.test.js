import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vercelConfig from '../../vercel.json';

const TRUST_PATHS = ['about', 'privacy', 'terms', 'contact', 'moderation'];

const headersFor = (source) => {
  const entry = vercelConfig.headers.find((header) => header.source === source);
  return Object.fromEntries(entry.headers.map((header) => [header.key, header.value]));
};

describe('Vercel routing and headers', () => {
  it('rewrites each trust route to its generated static file', () => {
    for (const route of TRUST_PATHS) {
      const rewrite = vercelConfig.rewrites.find((item) => item.source === `/${route}`);
      expect(rewrite?.destination).toBe(`/${route}/index.html`);
    }
  });

  it('keeps the SPA routes on the hashed app shell', () => {
    for (const route of ['/', '/login', '/register', '/profile', '/shared/(.*)']) {
      const rewrite = vercelConfig.rewrites.find((item) => item.source === route);
      expect(rewrite?.destination).toBe('/index.html');
    }
  });

  it('sets the baseline security headers on every response', () => {
    const headers = headersFor('/(.*)');

    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()');
    expect(headers['X-Frame-Options']).toBe('DENY');
  });

  it('keeps hashed assets immutable and unversioned icons short-lived', () => {
    expect(headersFor('/assets/(.*)')['Cache-Control']).toBe('public, max-age=31536000, immutable');
    expect(headersFor('/icons/(.*)')['Cache-Control']).toBe('public, max-age=86400');
    expect(headersFor('/og-image-1200x630.jpg')['Cache-Control']).toBe('public, max-age=86400');
  });

  it('lists six indexable URLs in the sitemap', () => {
    const sitemap = readFileSync(path.resolve('public/sitemap.xml'), 'utf8');

    expect(sitemap.match(/<loc>/g)).toHaveLength(6);
  });
});
