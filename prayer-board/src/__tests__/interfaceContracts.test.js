import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import en from '../i18n/locales/en.json';
import es from '../i18n/locales/es.json';

// Source-checkable interface contracts that jsdom cannot compute (media
// queries, rendered stroke, CSS transitions). Each check maps to one review
// finding so a regression fails here instead of only in a browser.

const srcRoot = path.resolve(process.cwd(), 'src');

const listFiles = (dir, extensions) => {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, extensions));
    else if (extensions.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
};

const read = (file) => fs.readFileSync(file, 'utf8');
const relative = (file) => path.relative(srcRoot, file).replaceAll('\\', '/');

const cssFiles = listFiles(srcRoot, ['.css']);
const jsxFiles = listFiles(srcRoot, ['.jsx']);

// Minimal CSS block tree: every declaration block with the preludes of its
// ancestors, so "is this hover inside @media (hover: hover)" is answerable.
const parseBlocks = (text, context = []) => {
  const blocks = [];
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open === -1) break;
    const prelude = text.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    let depth = 1;
    let j = open + 1;
    while (j < text.length && depth > 0) {
      if (text[j] === '{') depth += 1;
      else if (text[j] === '}') depth -= 1;
      j += 1;
    }
    const body = text.slice(open + 1, j - 1);
    blocks.push({ prelude, body, context });
    blocks.push(...parseBlocks(body, [...context, prelude]));
    i = j;
  }
  return blocks;
};

const allBlocks = cssFiles.flatMap((file) =>
  parseBlocks(read(file)).map((block) => ({ ...block, file: relative(file) }))
);

describe('interface contracts', () => {
  it('gates every :hover rule behind a hover-capable pointer', () => {
    const ungated = allBlocks
      .filter((block) => block.prelude.includes(':hover'))
      .filter((block) => ![...block.context, block.prelude].some((rule) => /@media\s*\(hover:\s*hover\)/.test(rule)))
      .map((block) => `${block.file}: ${block.prelude}`);
    expect(ungated).toEqual([]);
  });

  it('keeps :focus-visible styling outside the hover query', () => {
    const combined = allBlocks
      .filter((block) => block.prelude.includes(':hover') && block.prelude.includes(':focus-visible'))
      .map((block) => `${block.file}: ${block.prelude}`);
    expect(combined).toEqual([]);

    const focusBlocks = allBlocks.filter((block) => block.prelude.includes(':focus-visible'));
    expect(focusBlocks.length).toBeGreaterThan(0);
    expect(
      focusBlocks.filter((block) => block.context.some((rule) => /@media\s*\(hover/.test(rule)))
    ).toEqual([]);
  });

  it('holds 16px on mobile text fields', () => {
    const fields = [
      ['components/CommentSection.css', '.guest-name-input'],
      ['components/CommentSection.css', '.comment-input-row textarea'],
      ['components/CommentItem.css', '.comment-edit-state textarea'],
      ['components/PrayerRequestCard.css', '.prayer-card__testimony-textarea'],
    ];
    for (const [file, selector] of fields) {
      const covered = allBlocks.some(
        (block) =>
          block.file === file &&
          block.prelude.includes(selector) &&
          block.body.includes('font-size') &&
          block.context.some((rule) => /@media\s*\(max-width:\s*40rem\)/.test(rule)) &&
          /font-size:\s*max\(16px,\s*1rem\)/.test(block.body)
      );
      expect(covered, `${selector} in ${file}`).toBe(true);
    }
  });

  it('has plural forms for every counted comment string in both locales', () => {
    const locales = { en, es };
    for (const [language, messages] of Object.entries(locales)) {
      for (const [group, key] of [
        ['comments', 'title'],
        ['comments', 'sectionAria'],
        ['prayerCard', 'comments'],
      ]) {
        expect(messages[group][`${key}_one`], `${language}.${group}.${key}_one`).toBeTruthy();
        expect(messages[group][`${key}_other`], `${language}.${group}.${key}_other`).toBeTruthy();
      }
    }
  });

  it('uses one sign-in and one sign-up term per locale', () => {
    for (const messages of [en, es]) {
      expect(messages.header.login).toBe(messages.auth.login);
      expect(messages.header.signup).toBe(messages.auth.register);
      expect(messages.header.signup).toBe(messages.auth.createAccountBtn);
      expect(messages.header.signup).toBe(messages.auth.registerTitle);
    }
  });

  it('routes UI errors through locale keys instead of raw messages', () => {
    const surfaces = [
      'pages/LoginPage.jsx',
      'pages/RegisterPage.jsx',
      'pages/ProfilePage.jsx',
      'pages/PrayerWallPage.jsx',
      'components/RequestDisplay.jsx',
      'components/RipplePrayedButton.jsx',
    ];
    for (const file of surfaces) {
      const text = read(path.join(srcRoot, file));
      expect(text, `${file} shows a raw error message`).not.toMatch(/\b(?:err|error)\.message/);
    }
  });

  it('suppresses transitions around the theme swap', () => {
    const index = read(path.join(srcRoot, 'index.css'));
    expect(index).toMatch(/\.theme-switching \*/);
    expect(index).toMatch(/transition:\s*none\s*!important/);
    const theme = read(path.join(srcRoot, 'context/ThemeContext.jsx'));
    expect(theme).toContain("classList.add('theme-switching')");
    expect(theme).toContain("classList.remove('theme-switching')");
  });

  it('normalizes icon strokes to one rendered weight', () => {
    const base = read(path.join(srcRoot, 'styles/base.css'));
    expect(base).toMatch(/svg\.lucide\s*\{[^}]*stroke-width:\s*1\.75/);
    expect(base).toMatch(/svg\.lucide \*\s*\{[^}]*vector-effect:\s*non-scaling-stroke/);
    expect(jsxFiles.filter((file) => read(file).includes('animated-state-icons'))).toEqual([]);
  });
});
