// One function per key. Reading every key through this module keeps cache
// writes on keys a query actually observes.
export const queryKeys = {
  prayerRequests: (status) => ['prayerRequests', status],
  allPrayerRequests: () => ['prayerRequests'],
  comments: (requestId) => ['comments', requestId],
};
