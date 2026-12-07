import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { commentsAPI } from '../api/index.js';
import { safeSessionStorage } from '../utils/storage.js';

const okResponse = (body = {}) => ({ ok: true, json: async () => body });

describe('commentsAPI guest identity transport', () => {
  let fetchMock;

  beforeEach(() => {
    safeSessionStorage.clear();
    fetchMock = vi.fn().mockResolvedValue(okResponse({ comments: [] }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    safeSessionStorage.clear();
  });

  it('sends the guest identity as a header when listing comments', async () => {
    await commentsAPI.getByRequest('req-1', 'guest-1');

    const [url, config] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/requests\/req-1\/comments$/);
    expect(url).not.toContain('guest');
    expect(config.headers['X-Guest-Id']).toBe('guest-1');
  });

  it('sends the guest identity as a header when deleting a comment', async () => {
    await commentsAPI.delete('comment-1', 'guest-1');

    const [url, config] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/comments\/comment-1$/);
    expect(config.method).toBe('DELETE');
    expect(config.headers['X-Guest-Id']).toBe('guest-1');
  });

  it('keeps the auth and content headers alongside the guest header', async () => {
    safeSessionStorage.setItem('prayerBoard_token', 'token-1');

    await commentsAPI.getByRequest('req-1', 'guest-1');

    const [, config] = fetchMock.mock.calls[0];
    expect(config.headers.Authorization).toBe('Bearer token-1');
    expect(config.headers['Content-Type']).toBe('application/json');
    expect(config.headers['X-Guest-Id']).toBe('guest-1');
  });

  it('omits the guest header when there is no guest identity', async () => {
    await commentsAPI.getByRequest('req-1');

    const [, config] = fetchMock.mock.calls[0];
    expect(config.headers).not.toHaveProperty('X-Guest-Id');
  });
});
