import React from 'react';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { usePrayerRequests } from '../hooks/usePrayerRequests';
import { requestsAPI } from '../api/index.js';

vi.mock('../api/index.js', () => ({
  requestsAPI: { getAll: vi.fn() },
}));

const SNAPSHOT = {
  requests: [
    { id: '1', body: 'Snapshot prayer', createdAt: '2026-08-16T06:48:01.645Z' },
  ],
  pagination: { page: 1, limit: 20, totalPages: 1, totalCount: 1 },
};

const insertSnapshot = () => {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<script type="application/json" id="prayer-prerender">${JSON.stringify(SNAPSHOT)}</script>`
  );
};

const wrapperFor = (client) =>
  function Wrapper({ children }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };

const renderWall = (statusFilter) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => usePrayerRequests(statusFilter), { wrapper: wrapperFor(client) });
};

describe('usePrayerRequests initial data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The first paint must not wait for the network.
    requestsAPI.getAll.mockReturnValue(new Promise(() => {}));
  });

  afterEach(() => {
    document.getElementById('prayer-prerender')?.remove();
  });

  it('renders the build snapshot as fetched data instead of a skeleton', () => {
    insertSnapshot();
    const { result } = renderWall('open');

    expect(result.current.status).toBe('success');
    expect(result.current.data.pages[0].requests[0].body).toBe('Snapshot prayer');
  });

  it('leaves the open filter pending when no snapshot exists', () => {
    const { result } = renderWall('open');

    expect(result.current.status).toBe('pending');
  });

  it('ignores the snapshot on the answered filter', () => {
    insertSnapshot();
    const { result } = renderWall('answered');

    expect(result.current.status).toBe('pending');
  });
});
