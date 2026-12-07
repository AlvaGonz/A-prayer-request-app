const express = require('express');
const router = express.Router();
const {
    getSharedRequest,
    pray,
    unpray,
    commentShared
} = require('../controllers/requestController');

// All routes are public — anyone with the link can access
router.get('/:token', getSharedRequest);
router.post('/:token/pray', pray);
router.post('/:token/unpray', unpray);
router.post('/:token/comments', commentShared);

module.exports = router;
