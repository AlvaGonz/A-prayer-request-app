const sanitizeHtml = require('sanitize-html');
const Comment = require('../models/Comment');
const PrayerRequest = require('../models/PrayerRequest');
const { isValidObjectId } = require('../middleware/validateObjectId');
const {
  actorFromRequest,
  canModifyComment,
  commentView,
  reconcileCommentCount
} = require('../modules/commentAuthority');

// Sanitize input
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return sanitizeHtml(input.trim(), {
    allowedTags: [],
    allowedAttributes: {}
  });
};

// @desc    Get comments for a prayer request
// @route   GET /api/requests/:id/comments
// @access  Public
const getComments = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid request ID' });
    }

    // Match create: a missing or deleted request is a 404, not an empty list.
    const prayerRequest = await PrayerRequest.exists({
      _id: req.params.id,
      isDeleted: false
    });

    if (!prayerRequest) {
      return res.status(404).json({ error: 'Prayer request not found' });
    }

    const comments = await Comment.find({
      prayerRequest: req.params.id,
      isDeleted: false
    })
      .sort({ createdAt: 1 })
      .lean();

    const actor = actorFromRequest(req);
    const formattedComments = comments.map(c => commentView(c, actor));

    res.json({
      comments: formattedComments,
      count: formattedComments.length
    });
  } catch (error) {
    console.error('Get comments error:', error.message);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
};

// @desc    Create comment
// @route   POST /api/requests/:id/comments
// @access  Public (supports both authenticated and anonymous)
const createComment = async (req, res) => {
  try {
    let { body, authorName } = req.body;

    // Sanitize input
    body = sanitizeInput(body);
    authorName = sanitizeInput(authorName);

    // Validation
    if (!body || !body.trim() || body.length < 1 || body.length > 500) {
      return res.status(400).json({
        error: 'Comment must be between 1 and 500 characters'
      });
    }

    // Guest names are display data, bounded here so the input cannot bypass it.
    if (!req.user && authorName && authorName.length > 50) {
      return res.status(400).json({
        error: 'Author name must not exceed 50 characters'
      });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid request ID' });
    }

    // Check if prayer request exists
    const prayerRequest = await PrayerRequest.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!prayerRequest) {
      return res.status(404).json({ error: 'Prayer request not found' });
    }

    const actor = actorFromRequest(req);
    const commentData = {
      prayerRequest: req.params.id,
      body,
      authorName: actor?.user
        ? actor.user.displayName
        : (authorName && authorName.trim() ? authorName.trim() : 'Anonymous'),
      guestId: actor?.user ? null : (actor?.guestId || null)
    };

    if (actor?.user) {
      commentData.author = actor.user._id;
    }

    const comment = await Comment.create(commentData);
    await reconcileCommentCount(req.params.id);

    res.status(201).json({
      comment: commentView(comment, actor),
      message: 'Comment added successfully'
    });
  } catch (error) {
    console.error('Create comment error:', error.message);
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

// @desc    Delete comment (soft delete)
// @route   DELETE /api/comments/:id
// @access  Public (user author/admin or guest owner)
const deleteComment = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const actor = actorFromRequest(req);

    if (!canModifyComment(actor, comment)) {
      return res.status(403).json({ error: 'Not authorized to delete this comment' });
    }

    if (!comment.isDeleted) {
      comment.isDeleted = true;
      comment.deletedBy = actor?.user ? actor.user._id : null;
      comment.deletedAt = new Date();
      await comment.save();
      await reconcileCommentCount(comment.prayerRequest);
    }

    res.json({ message: 'Comment removed' });
  } catch (error) {
    console.error('Delete comment error:', error.message);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
};

// @desc    Update comment
// @route   PUT /api/comments/:id
// @access  Public (user author/admin or guest owner)
const updateComment = async (req, res) => {
  try {
    let { body } = req.body;
    body = sanitizeInput(body);

    if (!body || body.length < 1 || body.length > 500) {
      return res.status(400).json({ error: 'Comment must be between 1 and 500 characters' });
    }

    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid comment ID' });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment || comment.isDeleted) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    const actor = actorFromRequest(req);

    if (!canModifyComment(actor, comment)) {
      return res.status(403).json({ error: 'Not authorized to edit this comment' });
    }

    comment.body = body;
    comment.isEdited = true;
    await comment.save();

    res.json({ comment: commentView(comment, actor) });
  } catch (error) {
    console.error('Update comment error:', error.message);
    res.status(500).json({ error: 'Failed to update comment' });
  }
};

module.exports = {
  getComments,
  createComment,
  updateComment,
  deleteComment
};
