import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SharedPrayerPage from '../pages/SharedPrayerPage';
import { shareAPI, commentsAPI } from '../api';
import { AuthProvider } from '../context/AuthContext';
import { safeStorage } from '../utils/storage';

vi.mock('../api', () => ({
  authAPI: { me: vi.fn(), logout: vi.fn() },
  shareAPI: {
    getShared: vi.fn(),
    prayShared: vi.fn(),
    unprayShared: vi.fn(),
  },
  commentsAPI: {
    getByRequest: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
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
const createdAt = new Date('2026-12-07T10:00:00.000Z').toISOString();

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
  createdAt,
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
      <AuthProvider>
        <MemoryRouter initialEntries={[`/shared/${TOKEN}`]}>
          <Routes>
            <Route path="/shared/:token" element={<SharedPrayerPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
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
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
  });

  it('prays and unprays through the share-token transport', async () => {
    shareAPI.prayShared.mockResolvedValue({ prayedCount: 5, message: 'noted' });
    shareAPI.unprayShared.mockResolvedValue({ prayedCount: 4, message: 'removed' });
    renderPage();

    const button = await screen.findByRole('button', { name: 'prayerCard.prayAria' });
    expect(within(button).getByText('4')).toBeInTheDocument();

    fireEvent.click(button);

    await waitFor(() => expect(shareAPI.prayShared).toHaveBeenCalledWith(TOKEN));
    expect(showToast).toHaveBeenCalledWith('noted', 'success');
    await waitFor(() =>
      expect(within(prayButton('prayerCard.youPrayedAria')).getByText('5')).toBeInTheDocument()
    );
    expect(savedResponses()).toContain(REQUEST_ID);

    fireEvent.click(prayButton('prayerCard.youPrayedAria'));

    await waitFor(() => expect(shareAPI.unprayShared).toHaveBeenCalledWith(TOKEN));
    await waitFor(() =>
      expect(within(prayButton('prayerCard.prayAria')).getByText('4')).toBeInTheDocument()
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

    fireEvent.click(await screen.findByRole('button', { name: 'prayerCard.prayAria' }));

    await waitFor(() =>
      expect(within(prayButton('prayerCard.youPrayedAria')).getByText('5')).toBeInTheDocument()
    );

    await act(async () => {
      resolvePray({ prayedCount: 42, message: 'noted' });
    });

    await waitFor(() =>
      expect(within(prayButton('prayerCard.youPrayedAria')).getByText('42')).toBeInTheDocument()
    );
  });

  it("keeps a guest's prayer state through a remount", async () => {
    shareAPI.prayShared.mockResolvedValue({ prayedCount: 5, message: 'noted' });
    const first = renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'prayerCard.prayAria' }));
    await waitFor(() => expect(savedResponses()).toContain(REQUEST_ID));
    first.unmount();

    shareAPI.getShared.mockResolvedValue({ request: sharedRequest(5), comments: [] });
    renderPage();

    expect(await screen.findByRole('button', { name: 'prayerCard.youPrayedAria' })).toBeInTheDocument();
  });

  it('keeps the footer and modal counts in sync on a shared link', async () => {
    shareAPI.getShared.mockResolvedValue({
      request: { ...sharedRequest(4), body: 'A long prayer '.repeat(20) },
      comments: [],
    });
    shareAPI.prayShared.mockResolvedValue({ prayedCount: 5, message: 'noted' });
    shareAPI.unprayShared.mockResolvedValue({ prayedCount: 4, message: 'removed' });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'prayerCard.tapToRead' }));
    const dialog = await screen.findByRole('dialog');
    // The open modal hides the page from the accessibility tree, so the
    // footer control is read from the DOM.
    const footerButton = () => document.querySelector('.prayer-card-footer .ripple-prayed-button');
    const footerCount = () => document.querySelector('.prayer-card-footer .prayed-count').textContent;

    fireEvent.click(within(dialog).getByRole('button', { name: 'prayerCard.prayAria' }));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'prayerCard.youPrayedAria' })).toBeInTheDocument()
    );
    expect(footerButton()).toHaveAttribute('aria-pressed', 'true');
    expect(footerCount()).toBe('5');

    fireEvent.click(footerButton());
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'prayerCard.prayAria' })).toBeInTheDocument()
    );
    expect(footerButton()).toHaveAttribute('aria-pressed', 'false');
    expect(footerCount()).toBe('4');
  });

  it('renders a testimony on a shared answered request', async () => {
    const testimony = 'God answered our prayer in a way we did not expect.';
    shareAPI.getShared.mockResolvedValue({
      request: { ...sharedRequest(4), status: 'answered', testimony },
      comments: [],
    });

    renderPage();

    expect(await screen.findByText(testimony)).toBeInTheDocument();
    expect(screen.getByText('prayerCard.testimony')).toBeInTheDocument();
    expect(screen.getByText('prayerCard.answered')).toBeInTheDocument();
  });

  it('renders no testimony block on an open shared request', async () => {
    renderPage();

    expect(await screen.findByText('Please pray for my family')).toBeInTheDocument();
    expect(screen.queryByText('prayerCard.testimony')).not.toBeInTheDocument();
  });

  it('uses the wall comment rules and hides member-only controls', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [{
        id: 'comment-1',
        body: 'An encouraging word',
        authorName: 'A Friend',
        authorId: null,
        createdAt,
        canEdit: true,
      }],
    });

    renderPage();

    const textarea = await screen.findByPlaceholderText('comments.placeholder');
    expect(textarea).toHaveAttribute('maxlength', '300');
    expect(screen.getByText('0 / 300')).toBeInTheDocument();
    expect(await screen.findByText('An encouraging word')).toBeInTheDocument();
    expect(screen.getByLabelText('prayerCard.editComment')).toBeInTheDocument();
    expect(screen.getByLabelText('comments.deleteAria')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('comments.namePlaceholder')).toBeInTheDocument();

    expect(screen.queryByTestId('mark-answered-btn')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'share.button' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('prayerCard.hide')).not.toBeInTheDocument();
  });
});
