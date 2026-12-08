import { safeStorage } from '../utils/storage.js';

const GUEST_ID_KEY = 'prayer_guest_comment_id';
const GUEST_NAME_KEY = 'prayer_guest_comment_name';

const createId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

// One identity per browser: whoever asks first creates it, everyone later
// (including the editor after a reload) gets the same value back.
export const getGuestIdentity = () => {
  const storedId = safeStorage.getItem(GUEST_ID_KEY);
  if (storedId) return storedId;

  const id = createId();
  safeStorage.setItem(GUEST_ID_KEY, id);
  return id;
};

// The display name is a preference, not a credential: same storage policy as
// the identity so it survives reloads and private-mode failures alike.
export const getGuestDisplayName = () => safeStorage.getItem(GUEST_NAME_KEY) || '';

export const saveGuestDisplayName = (name) => {
  safeStorage.setItem(GUEST_NAME_KEY, name);
};
