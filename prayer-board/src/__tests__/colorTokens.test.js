import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

// Source-checkable color contracts: the tokens are CSS custom properties, so
// the test reads them and does the OKLCH -> sRGB -> WCAG math itself.

const css = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');

const readBlock = (selector) => {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`missing ${selector}`);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
};

const readToken = (block, name) => {
  const match = block.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`missing --${name}`);
  return match[1].trim();
};

// Theme blocks only override what changes; a token may alias one declared in
// :root, so resolve var() chains against the theme first and the root second.
const resolveToken = (block, name, seen = new Set()) => {
  if (seen.has(name)) throw new Error(`cyclic token --${name}`);
  seen.add(name);
  const raw = block.match(new RegExp(`--${name}:\\s*([^;]+);`))
    ? readToken(block, name)
    : readToken(dark, name);
  const alias = raw.match(/^var\(--([\w-]+)\)$/);
  return alias ? resolveToken(block, alias[1], seen) : raw;
};

const parseOklch = (value) => {
  const match = value.match(/oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)\s*\)/);
  if (!match) throw new Error(`not a plain oklch color: ${value}`);
  return { l: Number(match[1]) / 100, c: Number(match[2]), h: Number(match[3]) };
};

const oklchToOklab = ({ l, c, h }) => {
  const rad = (h * Math.PI) / 180;
  return { L: l, a: c * Math.cos(rad), b: c * Math.sin(rad) };
};

const oklabToLinearSrgb = ({ L, a, b }) => {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
};

const inSrgbGamut = (linear) =>
  Object.values(linear).every((channel) => channel >= -0.0005 && channel <= 1.0005);

const luminance = (linear) =>
  0.2126 * linear.r + 0.7152 * linear.g + 0.0722 * linear.b;

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const mixOklab = (from, to, weight) => ({
  L: from.L * weight + to.L * (1 - weight),
  a: from.a * weight + to.a * (1 - weight),
  b: from.b * weight + to.b * (1 - weight),
});

const toLinear = (value) => oklabToLinearSrgb(oklchToOklab(parseOklch(value)));

const dark = readBlock(':root {');
const light = readBlock('[data-theme="light"]');

describe('color token contracts', () => {
  it('keeps the light primary hover label at AA', () => {
    const hover = mixOklab(
      oklchToOklab(parseOklch(readToken(light, 'color-accent'))),
      oklchToOklab(parseOklch(readToken(light, 'color-paper'))),
      0.84
    );
    const ratio = contrast(oklabToLinearSrgb(hover), toLinear(readToken(light, 'color-accent-ink')));
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the control border at 3:1 against both surfaces in both themes', () => {
    for (const block of [dark, light]) {
      const border = toLinear(resolveToken(block, 'color-border-default'));
      expect(contrast(border, toLinear(resolveToken(block, 'color-paper')))).toBeGreaterThanOrEqual(3);
      expect(contrast(border, toLinear(resolveToken(block, 'color-paper-2')))).toBeGreaterThanOrEqual(3);
    }
  });

  it('declares every light color inside the sRGB gamut', () => {
    const names = [...light.matchAll(/--(color-[\w-]+):\s*([^;]+);/g)]
      .filter(([, , value]) => value.trim().startsWith('oklch('))
      .map(([, name, value]) => ({ name, value }));
    expect(names.length).toBeGreaterThan(0);
    const out = names.filter(({ value }) => !inSrgbGamut(toLinear(value)));
    expect(out.map(({ name, value }) => `--${name}: ${value}`)).toEqual([]);
  });

  it('keeps separators on the rule token, not the control border', () => {
    expect(readToken(dark, 'color-rule')).not.toBe(readToken(dark, 'color-border-default'));
  });
});
