const Comment = require('../models/Comment');
const PrayerRequest = require('../models/PrayerRequest');

// Guests prove identity with the same guestId they commented with. The header
// keeps it out of URLs; body and query remain for older clients.
const actorFromRequest = (req) => {
  if (req.user) return { user: req.user };
  const guestId = req.headers?.['x-guest-id'] || req.body?.guestId || req.query?.guestId;
  return guestId ? { guestId } : null;
};

const actorOwnsComment = (actor, comment) => {
  if (actor?.user) {
    return Boolean(comment.author && comment.author.toString() === actor.user._id.toString());
  }
  return Boolean(
    actor?.guestId &&
    comment.guestId &&
    !comment.author &&
    comment.guestId === actor.guestId
  );
};

const canModifyComment = (actor, comment) =>
  Boolean(actor?.user?.role === 'admin') || actorOwnsComment(actor, comment);

const commentView = (comment, actor) => ({
  id: comment._id,
  body: comment.body,
  authorName: comment.authorName,
  authorId: comment.author ? comment.author.toString() : null,
  isEdited: comment.isEdited,
  createdAt: comment.createdAt,
  canEdit: canModifyComment(actor, comment)
});

const reconcileCommentCount = async (prayerRequestId) => {
  const commentCount = await Comment.countDocuments({
    prayerRequest: prayerRequestId,
    isDeleted: false
  });
  await PrayerRequest.findByIdAndUpdate(prayerRequestId, { commentCount });
  return commentCount;
};

module.exports = {
  actorFromRequest,
  canModifyComment,
  commentView,
  reconcileCommentCount
};
