import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commentsAPI } from '../api/index.js';
import { queryKeys } from '../lib/queryKeys.js';

const newTempId = () => `temp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const commentsQueryOptions = (requestId, guestId) => ({
    queryKey: queryKeys.comments(requestId),
    queryFn: async () => {
        const data = await commentsAPI.getByRequest(requestId, guestId);
        return data.comments || [];
    },
});

export const useComments = (requestId, isOpen, guestId) => {
    return useQuery({
        ...commentsQueryOptions(requestId, guestId),
        enabled: isOpen,
    });
};

// Reads the list's cache without fetching, so the card count and the rendered
// list can never disagree. Falls back to the request's stored count until the
// list has loaded once.
export const useCommentCount = (requestId, fallbackCount = 0) => {
    const { data } = useQuery({
        ...commentsQueryOptions(requestId),
        enabled: false,
    });
    return data?.length ?? fallbackCount;
};

export const useCreateComment = (requestId, guestId) => {
    const queryClient = useQueryClient();
    const key = queryKeys.comments(requestId);

    return useMutation({
        mutationFn: async ({ text, authorName, isAnonymous }) => {
            const commentData = { body: text, authorName, isAnonymous, guestId };
            return await commentsAPI.create(requestId, commentData);
        },
        onMutate: async (newCommentInput) => {
            await queryClient.cancelQueries({ queryKey: key });
            const previousComments = queryClient.getQueryData(key);
            const tempId = newTempId();

            const optimisticComment = {
                id: tempId,
                body: newCommentInput.text,
                authorName: newCommentInput.authorName,
                authorId: null,
                createdAt: new Date().toISOString(),
                isPending: true,
                canEdit: false
            };

            queryClient.setQueryData(key, (old = []) => [...old, optimisticComment]);

            return { previousComments, tempId };
        },
        onError: (err, variables, context) => {
            if (context?.previousComments) {
                queryClient.setQueryData(key, context.previousComments);
            }
        },
        onSuccess: (data, variables, context) => {
            queryClient.setQueryData(key, (prev = []) => prev.map(c =>
                c.id === context?.tempId ? data.comment : c
            ));
        }
    });
};

export const useUpdateComment = (requestId, guestId) => {
    const queryClient = useQueryClient();
    const key = queryKeys.comments(requestId);

    return useMutation({
        mutationFn: async ({ commentId, newText }) => {
            return await commentsAPI.update(commentId, { body: newText, guestId });
        },
        onSuccess: (data) => {
            queryClient.setQueryData(key, (prev = []) => prev.map(c =>
                c.id === data.comment.id ? data.comment : c
            ));
        }
    });
};

export const useDeleteComment = (requestId, guestId) => {
    const queryClient = useQueryClient();
    const key = queryKeys.comments(requestId);

    return useMutation({
        mutationFn: async (commentId) => {
            return await commentsAPI.delete(commentId, guestId);
        },
        onSuccess: (data, commentId) => {
            queryClient.setQueryData(key, (prev = []) => prev.filter(c => c.id !== commentId));
        }
    });
};
