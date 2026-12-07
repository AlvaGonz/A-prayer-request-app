import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { commentsAPI } from '../api/index.js';
import {
  useComments,
  useCommentCount,
  useCreateComment,
  useUpdateComment,
  useDeleteComment,
} from '../hooks/useComments';
import { queryKeys } from '../lib/queryKeys';

vi.mock('../api/index.js', () => ({
  commentsAPI: {
    getByRequest: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const REQUEST_ID = 'request-1';
const GUEST_ID = 'guest-123';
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

const setup = ({ isOpen = true, fallbackCount = 0 } = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const hook = renderHook(() => ({
    list: useComments(REQUEST_ID, isOpen, GUEST_ID),
    count: useCommentCount(REQUEST_ID, fallbackCount),
    create: useCreateComment(REQUEST_ID, GUEST_ID),
    update: useUpdateComment(REQUEST_ID, GUEST_ID),
    remove: useDeleteComment(REQUEST_ID, GUEST_ID),
  }), { wrapper });

  return {
    queryClient,
    cachedComments: () => queryClient.getQueryData(queryKeys.comments(REQUEST_ID)),
    ...hook,
  };
};

describe('comment hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists comments through the key the mutation hooks write', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('c1', 'Existing comment')],
    });

    const { result } = setup();

    await waitFor(() => expect(result.current.list.data).toHaveLength(1));

    expect(commentsAPI.getByRequest).toHaveBeenCalledWith(REQUEST_ID, GUEST_ID);
    expect(result.current.count).toBe(1);
  });

  it('create writes the server comment to the observed key and the count follows', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('c1', 'Existing comment')],
    });
    commentsAPI.create.mockResolvedValue({
      comment: comment('c2', 'New comment'),
    });

    const { result, cachedComments } = setup();
    await waitFor(() => expect(result.current.list.data).toHaveLength(1));

    await act(async () => {
      await result.current.create.mutateAsync({
        text: 'New comment',
        authorName: 'Anonymous',
        isAnonymous: true,
      });
    });

    expect(cachedComments().map((c) => c.id)).toEqual(['c1', 'c2']);
    await waitFor(() => expect(result.current.list.data).toHaveLength(2));
    expect(result.current.list.data).toHaveLength(2);
    expect(result.current.count).toBe(cachedComments().length);
    expect(commentsAPI.create).toHaveBeenCalledWith(
      REQUEST_ID,
      expect.objectContaining({ body: 'New comment', guestId: GUEST_ID })
    );
  });

  it('adds an optimistic comment to the stored count before the list loads', async () => {
    let resolveCreate;
    commentsAPI.create.mockReturnValue(new Promise((resolve) => {
      resolveCreate = resolve;
    }));
    const { result } = setup({ isOpen: false, fallbackCount: 5 });

    expect(result.current.count).toBe(5);
    expect(commentsAPI.getByRequest).not.toHaveBeenCalled();

    let request;
    act(() => {
      request = result.current.create.mutateAsync({
        text: 'New comment',
        authorName: 'Guest',
        isAnonymous: true,
      });
    });

    await waitFor(() => expect(result.current.count).toBe(6));

    await act(async () => {
      resolveCreate({ comment: comment('new-1', 'New comment') });
      await request;
    });

    expect(result.current.count).toBe(6);
  });

  it('rolls the optimistic comment back when create fails', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('c1', 'Existing comment')],
    });
    commentsAPI.create.mockRejectedValue(new Error('server down'));

    const { result, cachedComments } = setup();
    await waitFor(() => expect(result.current.list.data).toHaveLength(1));

    await act(async () => {
      await result.current.create
        .mutateAsync({ text: 'Doomed', authorName: 'Anonymous', isAnonymous: true })
        .catch((error) => error);
    });

    expect(cachedComments()).toHaveLength(1);
    expect(result.current.count).toBe(1);
  });

  it('edit writes the updated comment to the observed key', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('c1', 'Before edit')],
    });
    commentsAPI.update.mockResolvedValue({
      comment: comment('c1', 'After edit', { isEdited: true }),
    });

    const { result, cachedComments } = setup();
    await waitFor(() => expect(result.current.list.data).toHaveLength(1));

    await act(async () => {
      await result.current.update.mutateAsync({
        commentId: 'c1',
        newText: 'After edit',
      });
    });

    expect(cachedComments()).toEqual([
      expect.objectContaining({ id: 'c1', body: 'After edit', isEdited: true }),
    ]);
    await waitFor(() =>
      expect(result.current.list.data[0].body).toBe('After edit')
    );
    expect(commentsAPI.update).toHaveBeenCalledWith('c1', {
      body: 'After edit',
      guestId: GUEST_ID,
    });
  });

  it('delete removes the comment from the observed key and the count drops with it', async () => {
    commentsAPI.getByRequest.mockResolvedValue({
      comments: [comment('c1', 'First'), comment('c2', 'Second')],
    });
    commentsAPI.delete.mockResolvedValue({ message: 'Comment removed' });

    const { result, cachedComments } = setup();
    await waitFor(() => expect(result.current.list.data).toHaveLength(2));

    await act(async () => {
      await result.current.remove.mutateAsync('c1');
    });

    expect(cachedComments().map((c) => c.id)).toEqual(['c2']);
    await waitFor(() => expect(result.current.list.data).toHaveLength(1));
    expect(result.current.list.data).toHaveLength(1);
    expect(result.current.count).toBe(cachedComments().length);
    expect(commentsAPI.delete).toHaveBeenCalledWith('c1', GUEST_ID);
  });
});
