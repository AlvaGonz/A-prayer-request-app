import { describe, it, expect, beforeEach, vi } from 'vitest';

const ready = (i18n) =>
  new Promise((resolve) => {
    if (!i18n.isInitializing) resolve(i18n);
    else i18n.on('initialized', () => resolve(i18n));
  });

// This jsdom build has no Storage, so give the detector the browser surface it reads.
const installStorage = () => {
  const store = new Map();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
      clear: () => store.clear(),
    },
  });
  return store;
};

describe('i18n served language', () => {
  let store;

  beforeEach(() => {
    vi.resetModules();
    store = installStorage();
    document.documentElement.lang = '';
  });

  it('serves Spanish on a first visit', async () => {
    const { default: i18n } = await import('../i18n/index.js');
    await ready(i18n);

    expect(i18n.language).toBe('es');
  });

  it('restores a saved English choice', async () => {
    store.set('prayerBoard_language', 'en');
    const { default: i18n } = await import('../i18n/index.js');
    await ready(i18n);

    expect(i18n.language).toBe('en');
  });

  it('pluralizes counted comment strings in both locales', async () => {
    const { default: i18n } = await import('../i18n/index.js');
    await ready(i18n);

    await i18n.changeLanguage('es');
    expect(i18n.t('comments.title', { count: 1 })).toBe('Comentario (1)');
    expect(i18n.t('comments.title', { count: 2 })).toBe('Comentarios (2)');
    expect(i18n.t('comments.sectionAria', { count: 1 })).toContain('1 comentario.');

    await i18n.changeLanguage('en');
    expect(i18n.t('comments.title', { count: 1 })).toBe('Comment (1)');
    expect(i18n.t('comments.title', { count: 0 })).toBe('Comments (0)');
  });
});
