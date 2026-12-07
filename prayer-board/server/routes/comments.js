const express = require('express');
const router = express.Router();
const {
  getComments,
  createComment,
  updateComment,
  deleteComment
} = require('../controllers/commentController');
const { optionalAuth } = require('../middleware/auth');

// Public routes - optional auth resolves the actor, guests use guestId
router.get('/requests/:id/comments', optionalAuth, getComments);
router.post('/requests/:id/comments', optionalAuth, createComment);

// Edit/delete are decided by the comment authority module
router.put('/comments/:id', optionalAuth, updateComment);
router.delete('/comments/:id', optionalAuth, deleteComment);

module.exports = router;
