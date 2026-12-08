const STATUSES = ['open', 'answered', 'archived', 'hidden'];

// Legal from -> to transitions and the roles allowed to make each one.
// Moderation states can be restored to open, or back to answered when the
// request had already been answered (the answer metadata is preserved).
const TRANSITIONS = {
  open: {
    open: ['author', 'admin'],
    answered: ['author'],
    archived: ['admin'],
    hidden: ['admin']
  },
  answered: {
    answered: ['author'],
    open: ['author', 'admin'],
    archived: ['admin'],
    hidden: ['admin']
  },
  archived: {
    archived: ['admin'],
    open: ['admin'],
    hidden: ['admin'],
    answered: ['admin']
  },
  hidden: {
    archived: ['admin'],
    hidden: ['admin'],
    open: ['admin'],
    answered: ['admin']
  }
};

const DENIED = {
  answered: 'Only the author can mark as answered',
  archived: 'Only admins can hide or archive',
  hidden: 'Only admins can hide or archive'
};

const denialFor = (request, status) => {
  if (status === 'answered' && ['hidden', 'archived'].includes(request.status)) {
    return 'This request is moderated; an admin must restore it first';
  }
  return DENIED[status] || 'Not authorized';
};

const rolesOf = (request, actor) => {
  const roles = [];
  if (request.author && actor && request.author.toString() === actor._id.toString()) {
    roles.push('author');
  }
  if (actor && actor.role === 'admin') roles.push('admin');
  return roles;
};

/**
 * Applies one status transition for an actor.
 * Returns { ok: true, request } or { ok: false, status, error }.
 */
const applyStatusChange = async (request, { status, testimony = null }, actor) => {
  const roles = rolesOf(request, actor);

  // Request-level authority comes first: a stranger learns nothing about the table.
  if (roles.length === 0) {
    return { ok: false, status: 403, error: 'Not authorized' };
  }

  if (!STATUSES.includes(status)) {
    return { ok: false, status: 400, error: 'Unknown status' };
  }

  const allowedRoles = TRANSITIONS[request.status]?.[status];
  if (!allowedRoles) {
    return {
      ok: false,
      status: 400,
      error: `Cannot change status from "${request.status}" to "${status}"`
    };
  }

  if (!allowedRoles.some((role) => roles.includes(role))) {
    return { ok: false, status: 403, error: denialFor(request, status) };
  }

  if (status === 'answered' && testimony && testimony.length > 1000) {
    return { ok: false, status: 400, error: 'Testimony must not exceed 1000 characters' };
  }

  request.status = status;
  if (status === 'answered') {
    // Re-answering may add a new testimony, but it must not erase the first one.
    if (testimony) request.testimony = testimony;
    // The answer happened once: keep its original time and actor.
    if (!request.answeredAt) {
      request.answeredAt = new Date();
      request.answeredBy = actor._id;
    }
  }
  await request.save();

  return { ok: true, request };
};

module.exports = { STATUSES, TRANSITIONS, applyStatusChange };
