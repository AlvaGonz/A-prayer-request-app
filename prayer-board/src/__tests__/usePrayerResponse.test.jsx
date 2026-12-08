import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestsAPI } from '../api/index.js';
import { usePrayerResponse } from '../hooks/usePrayerResponse';
import { queryKeys } from '../lib/queryKeys';
import { safeStorage } from '../utils/storage';

vi.mock('../api/index.js', () => ({
  requestsAPI: {
    pray: vi.fn(),
    unpray: vi.fn(),
  },
}));

const REQUEST_ID = 'request-1';

const wallPage = (prayedCount) => ({
  pages: [
    {
      requests: [{ id: REQUEST_ID, body: 'A prayer', prayedCount }],
      pagination: { page: 1, totalPages: 1 },
    },
  ],
  pageParams: [1],
});

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const setup = ({ initialCount = 4 } = {}) => {
  const queryClient = new QueryClient();
  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return {
    queryClient,
    ...renderHook(
      () => usePrayerResponse({ requestId: REQUEST_ID, initialCount }),
      { wrapper }
    ),
  };
};

const observedCount = (queryClient, status) =>
  queryClient.getQueryData(queryKeys.prayerRequests(status)).pages[0].requests[0]
    .prayedCount;

describe('usePrayerResponse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    safeStorage.clear();
  });

  it('updates the count and the observed wall cache before the server replies', async () => {
    const pending = deferred();
    requestsAPI.pray.mockReturnValue(pending.promise);
    const { result, queryClient } = setup();
    queryClient.setQueryData(queryKeys.prayerRequests('open'), wallPage(4));

    let request;
    act(() => {
      request = result.current.togglePray();
    });

    await waitFor(() => expect(result.current.count).toBe(5));
    expect(result.current.hasPrayed).toBe(true);
    expect(observedCount(queryClient, 'open')).toBe(5);

    await act(async () => {
      pending.resolve({ prayedCount: 5, message: 'noted' });
      await request;
    });
  });

  it('rolls back the count, the wall cache, and the viewer state on error', async () => {
    const pending = deferred();
    requestsAPI.pray.mockReturnValue(pending.promise);
    const { result, queryClient } = setup();
    queryClient.setQueryData(queryKeys.prayerRequests('open'), wallPage(4));

    let request;
    act(() => {
      request = result.current.togglePray().catch((error) => error);
    });

    await waitFor(() => expect(result.current.count).toBe(5));

    await act(async () => {
      pending.reject(new Error('server down'));
      await request;
    });

    expect(result.current.count).toBe(4);
    expect(result.current.hasPrayed).toBe(false);
    expect(observedCount(queryClient, 'open')).toBe(4);
    expect(JSON.parse(safeStorage.getItem('prayedRequests')) || []).not.toContain(
      REQUEST_ID
    );
  });

  it('writes the authoritative count to every wall filter the queries observe', async () => {
    requestsAPI.pray.mockResolvedValue({ prayedCount: 9, message: 'noted' });
    const { result, queryClient } = setup();
    queryClient.setQueryData(queryKeys.prayerRequests('open'), wallPage(4));
    queryClient.setQueryData(queryKeys.prayerRequests('answered'), wallPage(4));

    await act(async () => {
      await result.current.togglePray();
    });

    expect(result.current.count).toBe(9);
    expect(observedCount(queryClient, 'open')).toBe(9);
    expect(observedCount(queryClient, 'answered')).toBe(9);
  });

  it('keeps the previous authoritative count when the server omits it', async () => {
    requestsAPI.pray.mockResolvedValue({ message: 'noted' });
    const { result, queryClient } = setup({ initialCount: 4 });
    queryClient.setQueryData(queryKeys.prayerRequests('open'), wallPage(4));

    await act(async () => {
      await result.current.togglePray();
    });

    expect(result.current.count).toBe(4);
    expect(observedCount(queryClient, 'open')).toBe(4);
    expect(result.current.hasPrayed).toBe(true);
  });

  it('keeps the viewer response through a remount', async () => {
    requestsAPI.pray.mockResolvedValue({ prayedCount: 1, message: 'noted' });
    const first = setup({ initialCount: 0 });

    await act(async () => {
      await first.result.current.togglePray();
    });
    expect(first.result.current.hasPrayed).toBe(true);
    first.unmount();

    const second = setup({ initialCount: 1 });
    expect(second.result.current.hasPrayed).toBe(true);
  });

  it('reads the prayedRequests array persisted by the previous control', async () => {
    safeStorage.setItem('prayedRequests', JSON.stringify([REQUEST_ID]));
    requestsAPI.unpray.mockResolvedValue({ prayedCount: 0, message: 'removed' });
    const { result } = setup({ initialCount: 1 });

    expect(result.current.hasPrayed).toBe(true);

    await act(async () => {
      await result.current.togglePray();
    });

    expect(requestsAPI.unpray).toHaveBeenCalledWith(REQUEST_ID);
    expect(result.current.hasPrayed).toBe(false);
    expect(JSON.parse(safeStorage.getItem('prayedRequests'))).toEqual([]);
  });

  it('never lets the optimistic count drop below zero', async () => {
    safeStorage.setItem('prayedRequests', JSON.stringify([REQUEST_ID]));
    const pending = deferred();
    requestsAPI.unpray.mockReturnValue(pending.promise);
    const { result } = setup({ initialCount: 0 });

    let request;
    act(() => {
      request = result.current.togglePray();
    });

    await waitFor(() => expect(result.current.hasPrayed).toBe(false));
    expect(result.current.count).toBe(0);

    await act(async () => {
      pending.resolve({ prayedCount: 0, message: 'removed' });
      await request;
    });
  });
});
