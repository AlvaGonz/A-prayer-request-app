import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

// The app package lives inside the repo, so the repo root is one level up.
const repoRoot = path.resolve(process.cwd(), '..');
const hasRepo = fs.existsSync(path.join(repoRoot, '.github'));

const read = (...parts) => fs.readFileSync(path.join(repoRoot, ...parts), 'utf8');

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full).replaceAll('\\', '/'));
  }
  return out.sort();
}

describe.runIf(hasRepo)('repository contracts', () => {
  it('only deploys from pushes, never from pull requests', () => {
    const workflow = read('.github', 'workflows', 'deploy.yml');
    const triggers = workflow.slice(0, workflow.indexOf('jobs:'));
    expect(triggers).toMatch(/push:/);
    expect(triggers).not.toMatch(/pull_request/);
  });

  it('keeps the two verification-skill copies identical', () => {
    const roots = [
      path.join(repoRoot, '.opencode', 'skills', 'verify-prayer-board'),
      path.join(repoRoot, '.cursor', 'skills', 'verify-prayer-board'),
    ];
    const [a, b] = roots.map((root) => listFiles(root));
    expect(a.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
    for (const rel of a) {
      const left = fs.readFileSync(path.join(roots[0], rel));
      const right = fs.readFileSync(path.join(roots[1], rel));
      if (!left.equals(right)) {
        throw new Error(`verify-prayer-board copies differ at ${rel}`);
      }
    }
  });
});
