const idOf = (value) => (value ? value.toString() : null);

// The wall projection is the contract every request handler returns.
const wallView = (request) => ({
  id: idOf(request._id),
  body: request.body,
  authorName: request.authorName,
  isAnonymous: request.isAnonymous,
  prayedCount: request.prayedCount,
  commentCount: request.commentCount || 0,
  status: request.status,
  testimony: request.testimony || null,
  answeredAt: request.answeredAt || null,
  createdAt: request.createdAt,
  author: idOf(request.author)
});

// Shared links withhold author id and email; display name and testimony stay.
const sharedView = (request) => {
  const { author, ...view } = wallView(request);
  return view;
};

module.exports = { wallView, sharedView };
