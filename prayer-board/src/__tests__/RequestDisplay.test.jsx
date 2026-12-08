import React from 'react';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RequestDisplay from '../components/RequestDisplay';
import PrayerRequestCard from '../components/PrayerRequestCard';
import { commentsAPI, requestsAPI } from '../api/index.js';
import { safeStorage } from '../utils/storage';

vi.mock('../api/index.js', () => ({
  requestsAPI: { pray: vi.fn(), unpray: vi.fn() },
  commentsAPI: {
    getByRequest: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  shareAPI: { generateLink: vi.fn() },
}));

vi.mock('../hooks/useToast', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key, options) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
    i18n: { language: 'en' },
  }),
}));

const authState = vi.hoisted(() => ({
  current: { user: null, isAuthenticated: false },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => authState.current,
}));

const createdAt = new Date('2026-12-07T10:00:00.000Z').toISOString();
const AUTHOR_ID = 'author-1';

const baseRequest = (overrides = {}) => ({
  id: 'request-1',
  body: 'Please pray for my family',
  authorName: 'Ana',
  viewer: { isAuthor: false },
  isAnonymous: false,
  prayedCount: 7,
  commentCount: 1,
  status: 'open',
  testimony: null,
  answeredAt: null,
  createdAt,
  ...overrides,
});

const memberCapabilities = {
  canPray: true,
  canComment: true,
  canMarkAnswered: true,
  canShare: true,
  canModerate: false,
  viewerName: 'Ana',
};

const guestCapabilities = {
  canPray: true,
  canComment: true,
  canMarkAnswered: false,
  canShare: false,
  canModerate: false,
  viewerName: '',
};

const renderDisplay = (capabilities, { request = baseRequest(), commentsOpen = false } = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <RequestDisplay
        request={request}
        capabilities={capabilities}
        initialCommentsOpen={commentsOpen}
      />
    </QueryClientProvider>
  );
};

const renderWallCard = (request) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <PrayerRequestCard request={request} />
    </QueryClientProvider>
  );
};

const coreFields = () => {
  const article = screen.getByRole('article');
  return {
    author: within(article).getByText('Ana').textContent,
    body: within(article).getByText('Please pray for my family').textContent,
    status: within(article).getByText('prayerCard.answered').textContent,
    testimony: within(article).getByText('God answered us.').textContent,
    prayedCount: within(article).getByText('7').textContent,
  };
};

const commentRules = async () => {
  const textarea = await screen.findByPlaceholderText('comments.placeholder');
  expect(textarea).toHaveAttribute('maxlength', '300');
  expect(screen.getByText('0 / 300')).toBeInTheDocument();
  expect(await screen.findByText('An encouraging word')).toBeInTheDocument();
  expect(screen.getByLabelText('prayerCard.editComment')).toBeInTheDocument();
  expect(screen.getByLabelText('comments.deleteAria')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('comments.namePlaceholder')).toBeInTheDocument();
};

describe('RequestDisplay capabilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = { user: null, isAuthenticated: false };
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
  });

  it('renders the member controls the wall supplies', () => {
    renderDisplay(memberCapabilities);

    expect(screen.getByTestId('mark-answered-btn')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'share.button' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'prayerCard.prayAria:7' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /comments\.title|prayerCard\.addComment/ })).toBeInTheDocument();
    expect(screen.queryByLabelText('prayerCard.hide')).not.toBeInTheDocument();
  });

  it('renders the guest controls the shared page supplies', () => {
    renderDisplay(guestCapabilities);

    expect(screen.queryByTestId('mark-answered-btn')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'share.button' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('prayerCard.hide')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'prayerCard.prayAria:7' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /comments\.title|prayerCard\.addComment/ })).toBeInTheDocument();
  });

  it('renders moderation controls only when the viewer can moderate', () => {
    renderDisplay({ ...memberCapabilities, canMarkAnswered: false, canModerate: true });

    expect(screen.getByLabelText('prayerCard.hide')).toBeInTheDocument();
    expect(screen.getByLabelText('prayerCard.archive')).toBeInTheDocument();
    expect(screen.queryByTestId('mark-answered-btn')).not.toBeInTheDocument();
  });

  it('maps an author on the wall to member capabilities', () => {
    authState.current = {
      user: { id: AUTHOR_ID, displayName: 'Ana', role: 'member' },
      isAuthenticated: true,
    };

    renderWallCard(baseRequest({ viewer: { isAuthor: true } }));

    expect(screen.getByTestId('mark-answered-btn')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'share.button' })).toBeInTheDocument();
    expect(screen.queryByLabelText('prayerCard.hide')).not.toBeInTheDocument();
  });

  it('maps a wall admin to moderation but not answered', () => {
    authState.current = {
      user: { id: 'admin-1', displayName: 'Admin', role: 'admin' },
      isAuthenticated: true,
    };

    renderWallCard(baseRequest());

    expect(screen.getByLabelText('prayerCard.hide')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'share.button' })).toBeInTheDocument();
    expect(screen.queryByTestId('mark-answered-btn')).not.toBeInTheDocument();
  });

  it('maps a non-author member to the shared guest controls', () => {
    authState.current = {
      user: { id: 'someone-else', displayName: 'Other', role: 'member' },
      isAuthenticated: true,
    };

    renderWallCard(baseRequest());

    expect(screen.queryByTestId('mark-answered-btn')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'share.button' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('prayerCard.hide')).not.toBeInTheDocument();
  });
});

describe('RequestDisplay shared prayer response', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    safeStorage.clear();
    authState.current = { user: null, isAuthenticated: false };
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
  });

  const longRequest = () => baseRequest({
    body: 'A long prayer '.repeat(20),
    prayedCount: 7,
  });

  it('keeps the footer and modal counts in sync in both directions', async () => {
    requestsAPI.pray.mockResolvedValue({ prayedCount: 8, message: 'noted' });
    requestsAPI.unpray.mockResolvedValue({ prayedCount: 7, message: 'removed' });

    renderDisplay(memberCapabilities, { request: longRequest() });

    fireEvent.click(screen.getByRole('button', { name: 'prayerCard.tapToRead' }));
    const dialog = await screen.findByRole('dialog');
    // The open modal hides the page from the accessibility tree, so the
    // footer control is read from the DOM.
    const footerButton = () => document.querySelector('.prayer-card-footer .ripple-prayed-button');
    const footerCount = () => document.querySelector('.prayer-card-footer .prayed-count').textContent;

    // Praying in the modal updates the footer control.
    fireEvent.click(within(dialog).getByRole('button', { name: 'prayerCard.prayAria:7' }));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'prayerCard.youPrayedAria:8' })).toBeInTheDocument()
    );
    expect(footerButton()).toHaveAttribute('aria-pressed', 'true');
    expect(footerCount()).toBe('8');

    // Unpraying from the footer updates the modal control.
    fireEvent.click(footerButton());
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'prayerCard.prayAria:7' })).toBeInTheDocument()
    );
    expect(footerButton()).toHaveAttribute('aria-pressed', 'false');
    expect(footerCount()).toBe('7');
  });
});

describe('RequestDisplay parity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = { user: null, isAuthenticated: false };
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
  });

  it('renders the same request fields for member and guest viewers', () => {
    const request = baseRequest({
      status: 'answered',
      testimony: 'God answered us.',
    });

    const member = renderDisplay(memberCapabilities, { request });
    const memberFields = coreFields();
    member.unmount();

    renderDisplay(guestCapabilities, { request });
    expect(coreFields()).toEqual(memberFields);
  });

  it('applies the same comment length, edit, and delete rules to both viewers', async () => {
    const request = baseRequest({ commentCount: 1 });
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

    const member = renderDisplay(memberCapabilities, { request, commentsOpen: true });
    await waitFor(() => expect(commentsAPI.getByRequest).toHaveBeenCalled());
    await commentRules();
    member.unmount();

    renderDisplay(guestCapabilities, { request, commentsOpen: true });
    await commentRules();
  });
});
