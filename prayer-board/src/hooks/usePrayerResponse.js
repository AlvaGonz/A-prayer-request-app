import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { requestsAPI } from '../api/index.js';
import { queryKeys } from '../lib/queryKeys.js';
import { safeStorage } from '../utils/storage.js';

const PRAYED_STORAGE_KEY = 'prayedRequests';

// The wall and shared page already saved responses as a JSON id array under
// this key, so reading it keeps existing saved prayers after this migration.
const readPrayedRequests = () => {
  try {
    const stored = JSON.parse(safeStorage.getItem(PRAYED_STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

const writePrayedRequests = (requestId, prayed) => {
  const ids = readPrayedRequests().filter((id) => id !== requestId);
  if (prayed) ids.push(requestId);
  safeStorage.setItem(PRAYED_STORAGE_KEY, JSON.stringify(ids));
};

const withPrayedCount = (data, requestId, prayedCount) => {
  if (!data?.pages) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      requests: page.requests?.map((request) =>
        request.id === requestId ? { ...request, prayedCount } : request
      ),
    })),
  };
};

/**
 * Owns one viewer's prayer response: the count, whether this viewer prayed,
 * the persisted response, the optimistic update and its rollback, and the
 * cache write to every wall list that contains the request.
 * Surfaces differ only in transport: the wall's request API or the share token.
 */
export const usePrayerResponse = ({ requestId, initialCount = 0, transport = requestsAPI }) => {
  const queryClient = useQueryClient();
  const [count, setCount] = useState(initialCount ?? 0);
  const [hasPrayed, setHasPrayed] = useState(() => readPrayedRequests().includes(requestId));

  useEffect(() => {
    setCount(initialCount ?? 0);
  }, [initialCount]);

  useEffect(() => {
    setHasPrayed(readPrayedRequests().includes(requestId));
  }, [requestId]);

  const writeCountToWall = (prayedCount) => {
    queryClient.setQueriesData(
      { queryKey: queryKeys.allPrayerRequests() },
      (data) => withPrayedCount(data, requestId, prayedCount)
    );
  };

  const mutation = useMutation({
    mutationFn: ({ prayed }) =>
      prayed ? transport.unpray(requestId) : transport.pray(requestId),
    onMutate: async ({ prayed }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.allPrayerRequests() });
      const previousQueries = queryClient.getQueriesData({
        queryKey: queryKeys.allPrayerRequests(),
      });

      const nextCount = Math.max(0, count + (prayed ? -1 : 1));
      setCount(nextCount);
      setHasPrayed(!prayed);
      writeCountToWall(nextCount);

      return { previousQueries, count, hasPrayed };
    },
    onError: (_error, _variables, context) => {
      context?.previousQueries.forEach(([key, data]) => queryClient.setQueryData(key, data));
      if (context) {
        setCount(context.count);
        setHasPrayed(context.hasPrayed);
      }
    },
    onSuccess: (data, { prayed }, context) => {
      // The server count is authoritative; without one, keep the count from
      // before the optimistic increment rather than the optimistic value.
      const prayedCount = data.prayedCount ?? context?.count ?? count;
      setCount(prayedCount);
      setHasPrayed(!prayed);
      writePrayedRequests(requestId, !prayed);
      writeCountToWall(prayedCount);
    },
  });

  return {
    count,
    hasPrayed,
    isPending: mutation.isPending,
    togglePray: () => mutation.mutateAsync({ prayed: hasPrayed }),
  };
};
