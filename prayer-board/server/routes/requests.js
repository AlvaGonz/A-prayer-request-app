const express = require('express');
const router = express.Router();
const {
  getRequests,
  createRequest,
  pray,
  unpray,
  updateStatus,
  deleteRequest,
  generateShareLink,
  markAnswered
} = require('../controllers/requestController');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth');

// Public routes
router.get('/', optionalAuth, getRequests);
router.post('/', optionalAuth, createRequest); // Guests allowed
router.post('/:id/pray', pray);
router.post('/:id/unpray', unpray);

// Protected routes
router.post('/:id/share', protect, generateShareLink);
router.patch('/:id/status', protect, updateStatus);
router.patch('/:id/answer', protect, markAnswered);
router.delete('/:id', protect, adminOnly, deleteRequest);

module.exports = router;
