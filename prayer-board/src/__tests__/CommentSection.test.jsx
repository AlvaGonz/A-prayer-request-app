import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CommentSection from '../components/CommentSection';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastProvider';
import { commentsAPI } from '../api/index.js';
import { safeStorage } from '../utils/storage';

vi.mock('../api/index.js', () => ({
  authAPI: {
    me: vi.fn(),
    logout: vi.fn(),
  },
  commentsAPI: {
    getByRequest: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  APIError: class APIError extends Error {},
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key, options) =>
      options?.count !== undefined ? `${key}:${options.count}` : key,
    i18n: { language: 'en' }
  })
}));

const REQUEST_ID = 'req-123';
const createdAt = new Date('2026-12-07T10:00:00.000Z').toISOString();

const comment = (id, body, overrides = {}) => ({
  id,
  body,
  authorName: 'Anonymous',
  authorId: null,
  createdAt,
  canEdit: true,
  ...overrides,
});

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: Infinity },
    mutations: { retry: false }
  },
});

const renderSection = async (queryClient = createTestQueryClient()) => {
  let view;
  await act(async () => {
    view = render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <CommentSection requestId={REQUEST_ID} isOpen={true} onToggle={() => {}} />
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    );
  });
  return view;
};

const submitComment = async (text) => {
  const input = screen.getByPlaceholderText('comments.placeholder');
  await act(async () => {
    fireEvent.change(input, { target: { value: text } });
  });
  await act(async () => {
    fireEvent.click(screen.getByLabelText('comments.send'));
  });
};

describe('CommentSection - UI Logic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    safeStorage.clear();
  });

  it('renders existing comments', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('1', 'Existing comment', { canEdit: false })],
    });

    await renderSection();

    expect(await screen.findByText('Existing comment')).toBeInTheDocument();
  });

  it('renders the guest name a guest typed instead of the anonymous label', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('g1', 'A guest comment', {
        authorName: 'Maria',
        authorId: null,
        canEdit: false,
      })],
    });

    await renderSection();

    expect(await screen.findByText('Maria')).toBeInTheDocument();
    expect(screen.queryByText('comments.anonymous_author')).not.toBeInTheDocument();
  });

  it('submits a comment with the guest identity and shows it in the list', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
    commentsAPI.create.mockResolvedValue({
      comment: comment('new-1', 'New hopeful comment'),
    });

    await renderSection();
    await submitComment('New hopeful comment');

    await waitFor(() => {
      expect(commentsAPI.create).toHaveBeenCalled();
    });
    expect(commentsAPI.create).toHaveBeenCalledWith(
      REQUEST_ID,
      expect.objectContaining({ body: 'New hopeful comment' })
    );
    expect(commentsAPI.create.mock.calls[0][1].guestId).toBeTruthy();
    expect(await screen.findByText('New hopeful comment')).toBeInTheDocument();
    expect(screen.getByText('comments.title:1')).toBeInTheDocument();
  });

  it('clears the comment input after a successful send', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
    commentsAPI.create.mockResolvedValue({
      comment: comment('new-1', 'Opti comment'),
    });

    const { container } = await renderSection();
    await submitComment('Opti comment');

    await waitFor(() => {
      const charCount = container.querySelector('.comment-section__char-count');
      expect(charCount.textContent).toMatch(/0 \/ 300/);
    });
  });

  it('verifies quick reply updates input', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });

    await renderSection();
    const input = screen.getByPlaceholderText('comments.placeholder');
    fireEvent.click(screen.getByText('comments.quick.praying'));

    expect(input.value).toBe('comments.quick.praying');
  });

  it('keeps a guest comment editable after a reload', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
    commentsAPI.create.mockResolvedValue({
      comment: comment('guest-comment', 'My first comment'),
    });

    const first = await renderSection();
    await submitComment('My first comment');
    await waitFor(() => expect(commentsAPI.create).toHaveBeenCalled());
    const guestId = commentsAPI.create.mock.calls[0][1].guestId;
    first.unmount();

    // A reload starts with a fresh client; the server marks canEdit from the
    // guest identity the list request carries.
    commentsAPI.getByRequest.mockImplementation((requestId, callerGuestId) =>
      Promise.resolve({
        comments: [comment('guest-comment', 'My first comment', {
          canEdit: callerGuestId === guestId,
        })],
      })
    );

    await renderSection();
    await screen.findByText('My first comment');

    expect(commentsAPI.getByRequest).toHaveBeenLastCalledWith(REQUEST_ID, guestId);
    expect(screen.getByLabelText('prayerCard.editComment')).toBeInTheDocument();
  });

  it('creates the guest identity after mount and reuses it on every mount', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
    let idDuringLayout;
    const Probe = () => {
      React.useLayoutEffect(() => {
        idDuringLayout = safeStorage.getItem('prayer_guest_comment_id');
      });
      return null;
    };

    let first;
    await act(async () => {
      first = render(
        <QueryClientProvider client={createTestQueryClient()}>
          <AuthProvider>
            <ToastProvider>
              <CommentSection requestId={REQUEST_ID} isOpen={true} onToggle={() => {}} />
              <Probe />
            </ToastProvider>
          </AuthProvider>
        </QueryClientProvider>
      );
    });

    // Render wrote nothing; the identity appears after the mount effect.
    expect(idDuringLayout).toBeNull();
    const created = safeStorage.getItem('prayer_guest_comment_id');
    expect(created).toBeTruthy();
    await waitFor(() =>
      expect(commentsAPI.getByRequest).toHaveBeenCalledWith(REQUEST_ID, created)
    );
    expect(commentsAPI.getByRequest.mock.calls.every(([, guestId]) => guestId)).toBe(true);

    first.unmount();
    await renderSection();
    expect(safeStorage.getItem('prayer_guest_comment_id')).toBe(created);
  });

  it('edit shows the server comment without the component writing the cache', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('1', 'Before edit')],
    });
    commentsAPI.update.mockResolvedValue({
      comment: comment('1', 'After edit', { isEdited: true }),
    });

    await renderSection();
    await screen.findByText('Before edit');

    fireEvent.click(screen.getByLabelText('prayerCard.editComment'));
    fireEvent.change(screen.getByDisplayValue('Before edit'), {
      target: { value: 'After edit' },
    });
    await act(async () => {
      fireEvent.click(document.querySelector('.comment-save-btn'));
    });

    expect(await screen.findByText('After edit')).toBeInTheDocument();
    expect(commentsAPI.update).toHaveBeenCalledWith('1', expect.objectContaining({
      body: 'After edit',
    }));
  });

  it('labels the guest name and comment fields', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });

    await renderSection();

    expect(screen.getByLabelText('comments.namePlaceholder').id).toMatch(/^guest-name-/);
    expect(screen.getByLabelText('comments.placeholder').id).toMatch(/^new-comment-/);
  });

  it('keeps the comment draft and refocuses it when sending fails', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
    commentsAPI.create.mockRejectedValue(
      Object.assign(new Error('offline'), { statusCode: 500 })
    );

    await renderSection();
    await submitComment('Keep these words');

    await waitFor(() => {
      expect(screen.getByDisplayValue('Keep these words')).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText('comments.placeholder')).toHaveFocus();
  });

  it('remembers the guest display name across mounts', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });

    const first = await renderSection();
    fireEvent.change(screen.getByLabelText('comments.namePlaceholder'), {
      target: { value: 'Maria' },
    });
    first.unmount();

    await renderSection();
    expect(screen.getByLabelText('comments.namePlaceholder')).toHaveValue('Maria');
  });

  it('delete removes the comment from the rendered list after confirmation', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('1', 'Delete me')],
    });
    commentsAPI.delete.mockResolvedValue({ message: 'Comment removed' });

    await renderSection();
    await screen.findByText('Delete me');

    await act(async () => {
      fireEvent.click(screen.getByLabelText('comments.deleteAria'));
    });
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'comments.delete' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('Delete me')).not.toBeInTheDocument();
    });
    expect(screen.getByText('comments.title:0')).toBeInTheDocument();
  });

  it('names the inline edit field', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('1', 'Fix my wording')],
    });

    await renderSection();
    await screen.findByText('Fix my wording');
    fireEvent.click(screen.getByLabelText('prayerCard.editComment'));

    expect(screen.getByLabelText('prayerCard.editComment').tagName).toBe('TEXTAREA');
  });

  it('keeps an empty submit enabled, then describes and focuses the field', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });

    await renderSection();
    const submit = screen.getByLabelText('comments.send');
    expect(submit).not.toBeDisabled();

    fireEvent.click(submit);

    const textarea = screen.getByPlaceholderText('comments.placeholder');
    expect(await screen.findByText('comments.required')).toBeInTheDocument();
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-describedby', expect.stringContaining('new-comment-error'));
    // Focus lands a frame after the error state under full-suite load; 1s was flaky,
    // and shuffled runs did not reproduce a leaked cause (see docs/audits/2026-12-09).
    await waitFor(() => expect(textarea).toHaveFocus(), { timeout: 3000 });
  });

  it('keeps focus on the send button while a comment is pending', async () => {
    commentsAPI.getByRequest.mockResolvedValue({ comments: [] });
    commentsAPI.create.mockReturnValue(new Promise(() => {}));

    await renderSection();
    fireEvent.change(screen.getByPlaceholderText('comments.placeholder'), {
      target: { value: 'Slow comment' },
    });
    const submit = screen.getByLabelText('comments.send');
    submit.focus();
    fireEvent.click(submit);

    await waitFor(() => expect(submit).toHaveAttribute('aria-busy', 'true'));
    await waitFor(() => expect(submit).toHaveFocus());
  });
});
