import { render } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { usePageMeta, SITE_URL } from '../hooks/usePageMeta';

function Probe(props) {
  usePageMeta(props);
  return null;
}

function headValue(selector) {
  const el = document.head.querySelector(selector);
  return el?.getAttribute('content') ?? el?.getAttribute('href') ?? null;
}

describe('usePageMeta', () => {
  beforeEach(() => {
    document.head
      .querySelectorAll(
        'meta[name="description"], meta[name="robots"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"]'
      )
      .forEach((el) => el.remove());
  });

  afterEach(() => {
    document.documentElement.lang = 'es';
  });

  it('sets title, description, canonical, robots and language', () => {
    render(
      <Probe
        title="Prayer Board — Community Prayer Wall"
        description="Share prayer requests."
        path="/"
        language="en"
      />
    );

    expect(document.title).toBe('Prayer Board — Community Prayer Wall');
    expect(headValue('meta[name="description"]')).toBe('Share prayer requests.');
    expect(headValue('meta[name="robots"]')).toBe('index, follow');
    expect(headValue('link[rel="canonical"]')).toBe(`${SITE_URL}/`);
    expect(document.documentElement.lang).toBe('en');
  });

  it('marks private routes noindex', () => {
    render(
      <Probe
        title="Sign In | Prayer Board"
        description="Sign in."
        path="/login"
        noindex
        language="en"
      />
    );

    expect(headValue('meta[name="robots"]')).toBe('noindex, follow');
    expect(headValue('link[rel="canonical"]')).toBe(`${SITE_URL}/login`);
  });

  it('updates tags when the route changes', () => {
    const { rerender } = render(
      <Probe title="One" description="First" path="/" language="en" />
    );
    rerender(<Probe title="Two" description="Second" path="/profile" noindex language="en" />);

    expect(document.title).toBe('Two');
    expect(headValue('meta[name="description"]')).toBe('Second');
    expect(headValue('meta[name="robots"]')).toBe('noindex, follow');
    expect(headValue('link[rel="canonical"]')).toBe(`${SITE_URL}/profile`);
  });

  it('follows the i18n language', () => {
    render(<Probe title="Muro" description="Ora" path="/" language="es" />);

    expect(document.documentElement.lang).toBe('es');
  });

  it('mirrors the route into Open Graph and Twitter tags', () => {
    render(<Probe title="Acerca de Prayer Board" description="Quién lo opera." path="/about" language="es" />);

    const url = `${SITE_URL}/about`;
    expect(headValue('meta[property="og:title"]')).toBe('Acerca de Prayer Board');
    expect(headValue('meta[property="og:description"]')).toBe('Quién lo opera.');
    expect(headValue('meta[property="og:url"]')).toBe(url);
    expect(headValue('meta[name="twitter:title"]')).toBe('Acerca de Prayer Board');
    expect(headValue('meta[name="twitter:description"]')).toBe('Quién lo opera.');
    expect(headValue('meta[name="twitter:url"]')).toBe(url);
  });
});
