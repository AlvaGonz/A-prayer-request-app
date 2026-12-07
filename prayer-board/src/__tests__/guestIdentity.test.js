import { beforeEach, describe, expect, it } from 'vitest';
import { getGuestIdentity } from '../lib/guestIdentity';
import { safeStorage } from '../utils/storage';

describe('getGuestIdentity', () => {
  beforeEach(() => {
    safeStorage.clear();
  });

  it('creates one identity and returns it to every later caller', () => {
    const first = getGuestIdentity();
    const second = getGuestIdentity();

    expect(second).toBe(first);
    expect(safeStorage.getItem('prayer_guest_comment_id')).toBe(first);
  });

  it('reuses the identity saved by a previous visit', () => {
    safeStorage.setItem('prayer_guest_comment_id', 'saved-guest');

    expect(getGuestIdentity()).toBe('saved-guest');
  });
});
