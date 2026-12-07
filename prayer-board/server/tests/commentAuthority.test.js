const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

const app = require('../server');
const User = require('../models/User');
const PrayerRequest = require('../models/PrayerRequest');
const Comment = require('../models/Comment');
const {
  actorFromRequest,
  commentView,
  reconcileCommentCount
} = require('../modules/commentAuthority');

let emailSequence = 0;

afterEach(() => {
  vi.restoreAllMocks();
});

const createUser = async (role = 'member', isActive = true) => {
  emailSequence += 1;
  return User.create({
    displayName: `User ${emailSequence}`,
    email: `user${emailSequence}@example.com`,
    password: 'Password1',
    role,
    isActive
  });
};

const tokenFor = (user, algorithm = 'HS256') => jwt.sign(
  { id: user._id.toString() },
  process.env.JWT_SECRET,
  { algorithm, expiresIn: '1h' }
);

const createPrayerRequest = (extra = {}) => PrayerRequest.create({
  body: 'Please pray for peace in my family and for my friends.',
  authorName: 'Anonymous',
  ...extra
});

const postComment = (prayerRequestId, body = 'A comment', token = null, extra = {}) => {
  const req = request(app).post(`/api/requests/${prayerRequestId}/comments`);
  if (token) req.set('Authorization', `Bearer ${token}`);
  return req.send({ body, ...extra });
};

describe('comment authority module', () => {
  const commentId = new mongoose.Types.ObjectId();
  const authorId = new mongoose.Types.ObjectId();
  const createdAt = new Date();

  const userComment = {
    _id: commentId,
    author: authorId,
    guestId: null,
    body: 'A user comment',
    authorName: 'Member',
    isEdited: false,
    createdAt
  };

  const guestComment = {
    _id: commentId,
    author: null,
    guestId: 'guest-a',
    body: 'A guest comment',
    authorName: 'Guest',
    isEdited: false,
    createdAt
  };

  it('lets the author and an admin modify a user comment, and nobody else', () => {
    expect(commentView(userComment, { user: { _id: authorId, role: 'member' } }).canEdit).toBe(true);
    expect(commentView(userComment, { user: { _id: new mongoose.Types.ObjectId(), role: 'admin' } }).canEdit).toBe(true);
    expect(commentView(userComment, { user: { _id: new mongoose.Types.ObjectId(), role: 'member' } }).canEdit).toBe(false);
    expect(commentView(userComment, null).canEdit).toBe(false);
  });

  it('lets the owning guest modify a guest comment, and no other guest', () => {
    expect(commentView(guestComment, { guestId: 'guest-a' }).canEdit).toBe(true);
    expect(commentView(guestComment, { guestId: 'guest-b' }).canEdit).toBe(false);
    expect(commentView(guestComment, { user: { _id: authorId, role: 'member' } }).canEdit).toBe(false);
  });

  it('never exposes the raw guest identity in a comment view', () => {
    const view = commentView(guestComment, { guestId: 'guest-a' });
    expect(view).not.toHaveProperty('guestId');
    expect(JSON.stringify(view)).not.toContain('guest-a');
  });

  it('resolves the actor from the authenticated user before any guest identity', () => {
    const user = { _id: authorId, role: 'member' };
    expect(actorFromRequest({ user, body: { guestId: 'guest-a' } })).toEqual({ user });
    expect(actorFromRequest({ body: { guestId: 'guest-a' } })).toEqual({ guestId: 'guest-a' });
    expect(actorFromRequest({ query: { guestId: 'guest-b' } })).toEqual({ guestId: 'guest-b' });
    expect(actorFromRequest({ body: {}, query: {} })).toBeNull();
  });

  it('reads the guest identity header before the body and query fallbacks', () => {
    expect(actorFromRequest({
      headers: { 'x-guest-id': 'header-guest' },
      body: { guestId: 'body-guest' },
      query: { guestId: 'query-guest' }
    })).toEqual({ guestId: 'header-guest' });
    expect(actorFromRequest({
      headers: { 'x-guest-id': 'header-guest' },
      query: { guestId: 'query-guest' }
    })).toEqual({ guestId: 'header-guest' });
  });

  it('recomputes the count from live comments instead of trusting the stored value', async () => {
    const prayerRequest = await createPrayerRequest({ commentCount: 42 });
    await Comment.create({ prayerRequest: prayerRequest._id, body: 'one', authorName: 'A' });
    await Comment.create({ prayerRequest: prayerRequest._id, body: 'two', authorName: 'B', isDeleted: true });

    await expect(reconcileCommentCount(prayerRequest._id)).resolves.toBe(1);
    const updated = await PrayerRequest.findById(prayerRequest._id).lean();
    expect(updated.commentCount).toBe(1);
  });
});

describe('comment routes actor matrix', () => {
  let author;
  let admin;
  let stranger;
  let prayerRequest;

  beforeEach(async () => {
    author = await createUser();
    admin = await createUser('admin');
    stranger = await createUser();
    prayerRequest = await createPrayerRequest({
      author: author._id,
      authorName: author.displayName,
      isAnonymous: false
    });
  });

  it('lets the author edit and delete their own comment', async () => {
    const created = await postComment(prayerRequest._id, 'Original', tokenFor(author));
    expect(created.status).toBe(201);
    expect(created.body.comment.canEdit).toBe(true);
    expect(created.body.comment).not.toHaveProperty('guestId');

    const updated = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(author)}`)
      .send({ body: 'Edited' });
    expect(updated.status).toBe(200);
    expect(updated.body.comment.body).toBe('Edited');
    expect(updated.body.comment.isEdited).toBe(true);

    const deleted = await request(app)
      .delete(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(author)}`);
    expect(deleted.status).toBe(200);

    const stored = await Comment.findById(created.body.comment.id).lean();
    expect(stored.isDeleted).toBe(true);
    const requestAfter = await PrayerRequest.findById(prayerRequest._id).lean();
    expect(requestAfter.commentCount).toBe(0);
  });

  it('lets an admin edit and delete a member comment', async () => {
    const created = await postComment(prayerRequest._id, 'Original', tokenFor(author));

    const updated = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({ body: 'Moderated' });
    expect(updated.status).toBe(200);
    expect(updated.body.comment.body).toBe('Moderated');

    const deleted = await request(app)
      .delete(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(deleted.status).toBe(200);
    expect((await Comment.findById(created.body.comment.id).lean()).isDeleted).toBe(true);

    const guestComment = await postComment(prayerRequest._id, 'Guest comment', null, { guestId: 'guest-1' });
    const guestDeleted = await request(app)
      .delete(`/api/comments/${guestComment.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(guestDeleted.status).toBe(200);
    expect((await Comment.findById(guestComment.body.comment.id).lean()).isDeleted).toBe(true);
  });

  it('refuses a stranger and an anonymous reader', async () => {
    const created = await postComment(prayerRequest._id, 'Original', tokenFor(author));

    const strangerEdit = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(stranger)}`)
      .send({ body: 'Hijacked' });
    expect(strangerEdit.status).toBe(403);

    const strangerDelete = await request(app)
      .delete(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(stranger)}`);
    expect(strangerDelete.status).toBe(403);

    const anonymousEdit = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .send({ body: 'Hijacked' });
    expect(anonymousEdit.status).toBe(403);
  });

  it('does not trust tokens the shared optional-auth middleware rejects', async () => {
    const created = await postComment(prayerRequest._id, 'Original', tokenFor(author));

    const downgraded = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(admin, 'HS384')}`)
      .send({ body: 'Not trusted' });
    expect(downgraded.status).toBe(403);

    const inactiveAdmin = await createUser('admin', false);
    const inactive = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(inactiveAdmin)}`)
      .send({ body: 'Not trusted' });
    expect(inactive.status).toBe(403);
  });

  it('lets the owning guest edit and delete, and hides the guest identity from every reader', async () => {
    const created = await postComment(prayerRequest._id, 'Guest original', null, {
      authorName: 'Guest One',
      guestId: 'guest-1'
    });
    expect(created.status).toBe(201);
    expect(created.body.comment.canEdit).toBe(true);
    expect(created.body.comment).not.toHaveProperty('guestId');
    expect(JSON.stringify(created.body)).not.toContain('guest-1');

    const asOwner = await request(app)
      .get(`/api/requests/${prayerRequest._id}/comments`)
      .set('X-Guest-Id', 'guest-1');
    expect(asOwner.body.comments[0].canEdit).toBe(true);
    expect(JSON.stringify(asOwner.body)).not.toContain('guest-1');

    const asOwnerByQuery = await request(app)
      .get(`/api/requests/${prayerRequest._id}/comments?guestId=guest-1`);
    expect(asOwnerByQuery.body.comments[0].canEdit).toBe(true);

    const asOtherGuest = await request(app).get(`/api/requests/${prayerRequest._id}/comments?guestId=guest-2`);
    expect(asOtherGuest.body.comments[0].canEdit).toBe(false);

    const asReader = await request(app).get(`/api/requests/${prayerRequest._id}/comments`);
    expect(asReader.body.comments[0].canEdit).toBe(false);

    const otherEdit = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .send({ body: 'Hijacked', guestId: 'guest-2' });
    expect(otherEdit.status).toBe(403);

    const otherDelete = await request(app)
      .delete(`/api/comments/${created.body.comment.id}`)
      .send({ guestId: 'guest-2' });
    expect(otherDelete.status).toBe(403);

    const ownEdit = await request(app)
      .put(`/api/comments/${created.body.comment.id}`)
      .send({ body: 'Guest edited', guestId: 'guest-1' });
    expect(ownEdit.status).toBe(200);
    expect(ownEdit.body.comment.body).toBe('Guest edited');
    expect(ownEdit.body.comment).not.toHaveProperty('guestId');

    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const ownDelete = await request(app)
      .delete(`/api/comments/${created.body.comment.id}`)
      .set('X-Guest-Id', 'guest-1');
    expect(ownDelete.status).toBe(200);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();

    const stored = await Comment.findById(created.body.comment.id).lean();
    expect(stored.isDeleted).toBe(true);
    expect(stored.deletedBy).toBeNull();
    const requestAfter = await PrayerRequest.findById(prayerRequest._id).lean();
    expect(requestAfter.commentCount).toBe(0);
  });

  it('rejects a guest author name longer than 50 characters', async () => {
    const res = await postComment(prayerRequest._id, 'Too long', null, {
      authorName: 'a'.repeat(51),
      guestId: 'guest-1'
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Author name must not exceed 50 characters' });
    expect(await Comment.countDocuments({ prayerRequest: prayerRequest._id })).toBe(0);
  });

  it('keeps the comment count equal to the live comments after create and delete', async () => {
    await PrayerRequest.findByIdAndUpdate(prayerRequest._id, { commentCount: 99 });

    const first = await postComment(prayerRequest._id, 'First', tokenFor(author));
    expect(first.status).toBe(201);
    expect((await PrayerRequest.findById(prayerRequest._id).lean()).commentCount).toBe(1);

    const second = await postComment(prayerRequest._id, 'Second', null, { guestId: 'guest-1' });
    expect(second.status).toBe(201);
    expect((await PrayerRequest.findById(prayerRequest._id).lean()).commentCount).toBe(2);

    await request(app)
      .delete(`/api/comments/${first.body.comment.id}`)
      .set('Authorization', `Bearer ${tokenFor(author)}`);
    expect((await PrayerRequest.findById(prayerRequest._id).lean()).commentCount).toBe(1);

    const listed = await request(app).get(`/api/requests/${prayerRequest._id}/comments`);
    expect(listed.body.count).toBe(1);
    expect(listed.body.count).toBe((await PrayerRequest.findById(prayerRequest._id).lean()).commentCount);
  });

  it('reconciles the count on the shared-comment path too', async () => {
    const shared = await createPrayerRequest({ shareToken: 'shared-token-1', commentCount: 7 });

    const created = await request(app)
      .post('/api/shared/shared-token-1/comments')
      .send({ body: 'A shared comment', guestName: 'A Friend' });
    expect(created.status).toBe(201);
    expect(created.body.comment).not.toHaveProperty('guestId');

    const sharedView = await request(app).get('/api/shared/shared-token-1');
    expect(sharedView.status).toBe(200);
    expect(sharedView.body.request.commentCount).toBe(1);
    expect(sharedView.body.comments).toHaveLength(1);
    expect(sharedView.body.comments[0]).not.toHaveProperty('guestId');

    const stored = await PrayerRequest.findById(shared._id).lean();
    expect(stored.commentCount).toBe(1);
  });
});
