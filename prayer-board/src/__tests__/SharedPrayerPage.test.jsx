import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SharedPrayerPage from '../pages/SharedPrayerPage';
import { shareAPI } from '../api';
import { safeStorage } from '../utils/storage';

vi.mock('../api', () => ({
  shareAPI: {
    getShared: vi.fn(),
    prayShared: vi.fn(),
    unprayShared: vi.fn(),
    commentShared: vi.fn(),
  },
}));

const showToast = vi.fn();
vi.mock('../hooks/useToast', () => ({
  useToast: () => ({ showToast }),
}));

vi.mock('../components/Header', () => ({
  default: () => <header data-testid="header" />,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
  }),
}));

const REQUEST_ID = 'request-1';
const TOKEN = 'share-token-1';

// Mirrors the server's sharedView projection: same field names as the wall,
// minus author identity.
const sharedRequest = (prayedCount) => ({
  id: REQUEST_ID,
  body: 'Please pray for my family',
  authorName: 'Ana',
  isAnonymous: false,
  prayedCount,
  commentCount: 0,
  status: 'open',
  testimony: null,
  answeredAt: null,
  createdAt: new Date().toISOString(),
});

const renderPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/shared/${TOKEN}`]}>
        <Routes>
          <Route path="/shared/:token" element={<SharedPrayerPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

const prayButton = (label) => screen.getByRole('button', { name: label });
const savedResponses = () =>
  JSON.parse(safeStorage.getItem('prayedRequests') || '[]');

describe('SharedPrayerPage prayer response', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    safeStorage.clear();
    shareAPI.getShared.mockResolvedValue({ request: sharedRequest(4), comments: [] });
  });

  it('prays and unprays through the share-token transport', async () => {
    shareAPI.prayShared.mockResolvedValue({ prayedCount: 5, message: 'noted' });
    shareAPI.unprayShared.mockResolvedValue({ prayedCount: 4, message: 'removed' });
    renderPage();

    const button = await screen.findByRole('button', { name: 'share.prayButton' });
    expect(within(button).getByText('4')).toBeInTheDocument();

    fireEvent.click(button);

    await waitFor(() => expect(shareAPI.prayShared).toHaveBeenCalledWith(TOKEN));
    expect(showToast).toHaveBeenCalledWith('noted', 'success');
    await waitFor(() =>
      expect(within(prayButton('share.prayed')).getByText('5')).toBeInTheDocument()
    );
    expect(savedResponses()).toContain(REQUEST_ID);

    fireEvent.click(prayButton('share.prayed'));

    await waitFor(() => expect(shareAPI.unprayShared).toHaveBeenCalledWith(TOKEN));
    await waitFor(() =>
      expect(within(prayButton('share.prayButton')).getByText('4')).toBeInTheDocument()
    );
    expect(savedResponses()).not.toContain(REQUEST_ID);
  });

  it('owns the count before the transport replies, then shows the server count', async () => {
    let resolvePray;
    shareAPI.prayShared.mockReturnValue(
      new Promise((resolve) => {
        resolvePray = resolve;
      })
    );
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'share.prayButton' }));

    await waitFor(() =>
      expect(within(prayButton('share.prayed')).getByText('5')).toBeInTheDocument()
    );

    await act(async () => {
      resolvePray({ prayedCount: 42, message: 'noted' });
    });

    await waitFor(() =>
      expect(within(prayButton('share.prayed')).getByText('42')).toBeInTheDocument()
    );
  });

  it("keeps a guest's prayer state through a remount", async () => {
    shareAPI.prayShared.mockResolvedValue({ prayedCount: 5, message: 'noted' });
    const first = renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'share.prayButton' }));
    await waitFor(() => expect(savedResponses()).toContain(REQUEST_ID));
    first.unmount();

    shareAPI.getShared.mockResolvedValue({ request: sharedRequest(5), comments: [] });
    renderPage();

    expect(await screen.findByRole('button', { name: 'share.prayed' })).toBeInTheDocument();
  });

  it('renders the testimony on an answered shared request', async () => {
    const testimony = 'God answered our prayer in a way we did not expect.';
    shareAPI.getShared.mockResolvedValue({
      request: { ...sharedRequest(4), status: 'answered', testimony },
      comments: [],
    });

    renderPage();

    expect(await screen.findByText(testimony)).toBeInTheDocument();
    expect(screen.getByText('prayerCard.testimony')).toBeInTheDocument();
  });

  it('renders no testimony block on an open shared request', async () => {
    renderPage();

    expect(await screen.findByText('Please pray for my family')).toBeInTheDocument();
    expect(screen.queryByText('prayerCard.testimony')).not.toBeInTheDocument();
  });
});
