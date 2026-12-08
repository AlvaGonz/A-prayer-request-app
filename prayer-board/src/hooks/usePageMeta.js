import { useEffect } from 'react';

export const SITE_URL = 'https://prayer-board-virid.vercel.app';

function upsertMeta(name, content, attr = 'name') {
  let tag = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

// One head update per route; no extra dependency for a handful of tags.
export function usePageMeta({ title, description, path = '/', noindex = false, language }) {
  useEffect(() => {
    const url = `${SITE_URL}${path}`;
    document.title = title;
    document.documentElement.lang = language?.startsWith('es') ? 'es' : 'en';
    upsertMeta('description', description);
    upsertMeta('robots', noindex ? 'noindex, follow' : 'index, follow');
    upsertCanonical(url);
    upsertMeta('og:title', title, 'property');
    upsertMeta('og:description', description, 'property');
    upsertMeta('og:url', url, 'property');
    upsertMeta('twitter:title', title);
    upsertMeta('twitter:description', description);
    upsertMeta('twitter:url', url);
  }, [title, description, path, noindex, language]);
}
