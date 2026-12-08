const sanitizeHtml = require('sanitize-html');
const crypto = require('crypto');
const PrayerRequest = require('../models/PrayerRequest');
const Comment = require('../models/Comment');
const { isValidObjectId } = require('../middleware/validateObjectId');
const { recordPrayerResponse } = require('../services/prayerResponse');
const { wallView, sharedView } = require('../services/requestView');
const { reconcileCommentCount } = require('../modules/commentAuthority');
const { applyStatusChange } = require('../modules/statusTransition');

// Sanitize input
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return sanitizeHtml(input.trim(), {
    allowedTags: [],
    allowedAttributes: {}
  });
};

// @desc    Get all prayer requests
// @route   GET /api/requests
// @access  Public
const getRequests = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status || 'open';

    // Moderation states are admin-only. The wall's admin tabs rely on this;
    // without it anyone could read hidden or archived prayers by URL.
    const moderationStatuses = ['hidden', 'archived', 'all'];
    if (moderationStatuses.includes(status) && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const query = {
      isDeleted: false
    };

    if (status !== 'all') {
      query.status = status;
    }

    const total = await PrayerRequest.countDocuments(query);

    const requests = await PrayerRequest.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const formattedRequests = requests.map((request) => wallView(request, req.user));

    res.json({
      requests: formattedRequests,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        totalCount: total
      }
    });
  } catch (error) {
    console.error('Get requests error:', error.message);
    res.status(500).json({ error: 'Failed to fetch prayer requests' });
  }
};

// @desc    Create prayer request
// @route   POST /api/requests
// @access  Public (guests allowed)
const createRequest = async (req, res) => {
  try {
    let { body, isAnonymous } = req.body;
    if (isAnonymous === undefined) isAnonymous = true;

    // Sanitize input
    body = sanitizeInput(body);

    // Validation
    if (!body || !body.trim() || body.length < 10 || body.length > 1000) {
      return res.status(400).json({
        error: 'Request body must be between 10 and 1000 characters'
      });
    }

    const request = await PrayerRequest.create({
      body,
      isAnonymous: req.user ? isAnonymous : true,
      author: req.user ? req.user._id : null,
      authorName: req.user && !isAnonymous ? req.user.displayName : 'Anonymous'
    });

    res.status(201).json({
      request: wallView(request, req.user)
    });
  } catch (error) {
    console.error('Create request error:', error.message);
    res.status(500).json({ error: 'Failed to create prayer request' });
  }
};

// @desc    Record or remove a prayer response
// @route   POST /api/requests/:id/(un)pray, POST /api/shared/:token/(un)pray
// @access  Public
const prayerResponse = (action) => async (req, res) => {
  try {
    const result = await recordPrayerResponse(
      { id: req.params.id, token: req.params.token },
      action
    );

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json({
      prayedCount: result.prayedCount,
      message: result.message
    });
  } catch (error) {
    console.error('Prayer response error:', error);
    res.status(500).json({ error: 'Failed to record prayer' });
  }
};

const pray = prayerResponse('pray');
const unpray = prayerResponse('unpray');

// @desc    Change request status
// @route   PATCH /api/requests/:id/status, PATCH /api/requests/:id/answer
// @access  Private
// Both status routes are thin adapters over the transition module.
const statusChange = (targetStatus) => async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid request ID' });
    }

    const request = await PrayerRequest.findById(req.params.id);

    if (!request || request.isDeleted) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const body = req.body || {};
    const testimony = typeof body.testimony === 'string'
      ? sanitizeInput(body.testimony) || null
      : null;

    const result = await applyStatusChange(
      request,
      { status: targetStatus || body.status, testimony },
      req.user
    );

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    res.json({
      request: wallView(result.request, req.user)
    });
  } catch (error) {
    console.error('Update status error:', error.message);
    res.status(500).json({ error: 'Failed to update status' });
  }
};

const updateStatus = statusChange();
const markAnswered = statusChange('answered');

// @desc    Soft delete request
// @route   DELETE /api/requests/:id
// @access  Private (Admin only)
const deleteRequest = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid request ID' });
    }

    const request = await PrayerRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    // Soft delete
    request.isDeleted = true;
    request.deletedBy = req.user._id;
    request.deletedAt = new Date();
    await request.save();

    res.json({ message: 'Request removed' });
  } catch (error) {
    console.error('Delete request error:', error.message);
    res.status(500).json({ error: 'Failed to delete request' });
  }
};

// @desc    Generate a shareable link for a prayer request
// @route   POST /api/requests/:id/share
// @access  Private (author or admin)
const generateShareLink = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid request ID' });
    }

    const request = await PrayerRequest.findById(req.params.id);

    if (!request || request.isDeleted) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const isAuthor = request.author && request.author.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to share this request' });
    }

    if (!request.shareToken) {
      request.shareToken = crypto.randomBytes(16).toString('hex');
      await request.save();
    }

    res.json({
      shareToken: request.shareToken,
      shareUrl: `/shared/${request.shareToken}`
    });
  } catch (error) {
    console.error('Generate share link error:', error.message);
    res.status(500).json({ error: 'Failed to generate share link' });
  }
};

// @desc    Get a shared prayer request by token
// @route   GET /api/shared/:token
// @access  Public
const getSharedRequest = async (req, res) => {
  try {
    const request = await PrayerRequest.findOne({
      shareToken: req.params.token,
      isDeleted: false
    }).lean();

    if (!request) {
      return res.status(404).json({ error: 'Shared prayer request not found' });
    }

    const comments = await Comment.find({
      prayerRequest: request._id,
      isDeleted: false
    })
      .sort({ createdAt: 1 })
      .lean();

    const formattedComments = comments.map(c => ({
      id: c._id,
      body: c.body,
      authorName: c.authorName,
      createdAt: c.createdAt
    }));

    res.json({
      request: sharedView(request),
      comments: formattedComments
    });
  } catch (error) {
    console.error('Get shared request error:', error.message);
    res.status(500).json({ error: 'Failed to fetch shared prayer request' });
  }
};

// @desc    Add a guest comment to a shared request
// @route   POST /api/shared/:token/comments
// @access  Public
const commentShared = async (req, res) => {
  try {
    let { body, guestName } = req.body;

    body = sanitizeInput(body);
    guestName = sanitizeInput(guestName || 'A Friend');

    if (!body || body.length < 1 || body.length > 500) {
      return res.status(400).json({ error: 'Comment must be between 1 and 500 characters' });
    }

    if (guestName.length > 50) {
      guestName = guestName.substring(0, 50);
    }

    const request = await PrayerRequest.findOne({
      shareToken: req.params.token,
      isDeleted: false
    });

    if (!request) {
      return res.status(404).json({ error: 'Shared prayer request not found' });
    }

    const comment = await Comment.create({
      body,
      authorName: guestName,
      author: null,
      prayerRequest: request._id
    });

    await reconcileCommentCount(request._id);

    res.status(201).json({
      comment: {
        id: comment._id,
        body: comment.body,
        authorName: comment.authorName,
        createdAt: comment.createdAt
      }
    });
  } catch (error) {
    console.error('Comment shared error:', error.message);
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

module.exports = {
  getRequests,
  createRequest,
  pray,
  unpray,
  updateStatus,
  deleteRequest,
  generateShareLink,
  getSharedRequest,
  commentShared,
  markAnswered
};
