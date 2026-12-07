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
 * The count changes in one atomic update so concurrent responses add up.
 * Returns { prayedCount, message } on success, or { status, error } when rejected.
 */
const recordPrayerResponse = async ({ id, token }, action) => {
  if (id !== undefined && !isValidObjectId(id)) {
    return { status: 400, error: 'Invalid request ID' };
  }

  const { delta, message } = RESPONSES[action];
  const filter = id !== undefined
    ? { _id: id, isDeleted: false }
    : { shareToken: token, isDeleted: false };

  const request = await PrayerRequest.findOneAndUpdate(
    filter,
    [{
      $set: {
        prayedCount: {
          $max: [0, { $add: [{ $ifNull: ['$prayedCount', 0] }, delta] }]
        }
      }
    }],
    { returnDocument: 'after', updatePipeline: true }
  ).lean();

  if (!request) {
    return { status: 404, error: 'Request not found' };
  }

  return { prayedCount: request.prayedCount, message };
};

module.exports = { recordPrayerResponse };
