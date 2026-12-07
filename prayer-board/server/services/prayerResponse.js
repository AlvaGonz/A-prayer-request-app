const PrayerRequest = require('../models/PrayerRequest');
const { isValidObjectId } = require('../middleware/validateObjectId');

const RESPONSES = {
  pray: {
    delta: 1,
    message: 'Your prayer has been noted. Thank you for lifting this up.'
  },
  unpray: {
    delta: -1,
    message: 'Praise removed.'
  }
};

/**
 * Records one prayer response for a request identified by id or share token.
 * Returns { prayedCount, message } on success, or { status, error } when rejected.
 */
const recordPrayerResponse = async ({ id, token }, action) => {
  if (id !== undefined && !isValidObjectId(id)) {
    return { status: 400, error: 'Invalid request ID' };
  }

  const request = await PrayerRequest.findOne(id !== undefined ? { _id: id } : { shareToken: token });

  if (!request || request.isDeleted) {
    return { status: 404, error: 'Request not found' };
  }

  const { delta, message } = RESPONSES[action];
  const currentCount = Number.isFinite(request.prayedCount) ? request.prayedCount : 0;
  request.prayedCount = Math.max(0, currentCount + delta);
  await request.save();

  return { prayedCount: request.prayedCount, message };
};

module.exports = { recordPrayerResponse };
