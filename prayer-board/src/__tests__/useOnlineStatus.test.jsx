import { describe, it, expect, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

describe('useOnlineStatus', () => {
  const original = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');

  afterEach(() => {
    if (original) Object.defineProperty(window.navigator, 'onLine', original);
    else delete window.navigator.onLine;
  });

  it('starts online and follows browser offline/online events', () => {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);

    act(() => { window.dispatchEvent(new Event('offline')); });
    expect(result.current).toBe(false);

    act(() => { window.dispatchEvent(new Event('online')); });
    expect(result.current).toBe(true);
  });
});
