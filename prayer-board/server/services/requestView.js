const idOf = (value) => (value ? value.toString() : null);

// The wall projection is the contract every request handler returns. The
// author id is only visible to the author and admins; everyone else gets the
// viewer relationship so the client can still decide what to show.
const wallView = (request, viewer = null) => {
  const authorId = idOf(request.author);
  const viewerId = idOf(viewer?._id);
  const isAuthor = Boolean(authorId && viewerId && authorId === viewerId);

  const view = {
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
    viewer: { isAuthor }
  };

  if (isAuthor || viewer?.role === 'admin') {
    view.author = authorId;
  }

  return view;
};

// Shared links withhold author identity; display name and testimony stay.
const sharedView = (request) => {
  const { author, viewer, ...view } = wallView(request);
  return view;
};

module.exports = { wallView, sharedView };
