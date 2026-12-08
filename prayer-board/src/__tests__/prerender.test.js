import { describe, it, expect } from 'vitest';
import {
  H1,
  buildFallbackHtml,
  escapeHtml,
  injectFallback,
} from '../../scripts/prerender.mjs';

describe('build-time prerender fallback', () => {
  it('escapes request text and omits author identity', () => {
    const html = buildFallbackHtml([
      {
        id: '1',
        body: '<script>alert(1)</script>',
        authorName: 'Ana',
        createdAt: '2026-08-16T06:48:01.645Z',
        prayedCount: 2,
        commentCount: 0,
      },
    ]);

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('Ana');
    expect(html).toContain('2 oraciones');
    expect(html).toContain('0 comentarios');
  });

  it('always injects the H1 and intro when the API returns nothing', () => {
    const fallback = buildFallbackHtml([]);

    expect(fallback).toContain(H1);
    expect(fallback).not.toContain('prayer-card');
    expect(fallback).not.toContain('feed-end-message');
  });

  it('replaces the empty root in the built HTML', () => {
    const out = injectFallback('<body><div id="root"></div></body>', buildFallbackHtml([]));

    expect(out).toContain('<div id="root">');
    expect(out).not.toContain('<div id="root"></div>');
  });

  it('escapes every HTML-significant character', () => {
    expect(escapeHtml(`a&<>"'`)).toBe('a&amp;&lt;&gt;&quot;&#39;');
  });
});
