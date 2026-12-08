process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');
const Comment = require('../models/Comment');
const User = require('../models/User');
const { wallView, sharedView } = require('../services/requestView');

const REQUEST_ID = '507f1f77bcf86cd799439011';
const AUTHOR_ID = '507f191e810c19729de860ea';
const ADMIN_ID = '507f191e810c19729de860eb';
const CREATED_AT = new Date('2026-01-02T03:04:05.000Z');
const ANSWERED_AT = new Date('2026-02-03T04:05:06.000Z');
const BODY = 'Please pray for peace and healing for my family.';
const TESTIMONY = 'God answered in a way we did not expect.';

const answeredRequest = {
    _id: new mongoose.Types.ObjectId(REQUEST_ID),
    body: BODY,
    authorName: 'Ada',
    isAnonymous: false,
    prayedCount: 4,
    commentCount: 2,
    status: 'answered',
    testimony: TESTIMONY,
    answeredAt: ANSWERED_AT,
    createdAt: CREATED_AT,
    author: new mongoose.Types.ObjectId(AUTHOR_ID),
    isDeleted: false,
    shareToken: 'share-token'
};

describe('wallView', () => {
    it('returns the golden wall shape for a guest without the author id', () => {
        expect(wallView(answeredRequest)).toEqual({
            id: REQUEST_ID,
            body: BODY,
            authorName: 'Ada',
            isAnonymous: false,
            prayedCount: 4,
            commentCount: 2,
            status: 'answered',
            testimony: TESTIMONY,
            answeredAt: ANSWERED_AT,
            createdAt: CREATED_AT,
            viewer: { isAuthor: false }
        });
    });

    it('normalizes an open request with no author', () => {
        const openRequest = {
            _id: new mongoose.Types.ObjectId(REQUEST_ID),
            body: BODY,
            authorName: 'Anonymous',
            isAnonymous: true,
            prayedCount: 0,
            status: 'open',
            createdAt: CREATED_AT
        };

        expect(wallView(openRequest)).toEqual({
            id: REQUEST_ID,
            body: BODY,
            authorName: 'Anonymous',
            isAnonymous: true,
            prayedCount: 0,
            commentCount: 0,
            status: 'open',
            testimony: null,
            answeredAt: null,
            createdAt: CREATED_AT,
            viewer: { isAuthor: false }
        });
    });

    it('keeps the author id for the author and marks the relationship', () => {
        const view = wallView(answeredRequest, { _id: new mongoose.Types.ObjectId(AUTHOR_ID), role: 'member' });

        expect(view.author).toBe(AUTHOR_ID);
        expect(view.viewer).toEqual({ isAuthor: true });
    });

    it('keeps the author id for an admin without claiming authorship', () => {
        const view = wallView(answeredRequest, { _id: new mongoose.Types.ObjectId(ADMIN_ID), role: 'admin' });

        expect(view.author).toBe(AUTHOR_ID);
        expect(view.viewer).toEqual({ isAuthor: false });
    });
});

describe('sharedView', () => {
    it('returns the golden shared shape without author identity', () => {
        expect(sharedView(answeredRequest)).toEqual({
            id: REQUEST_ID,
            body: BODY,
            authorName: 'Ada',
            isAnonymous: false,
            prayedCount: 4,
            commentCount: 2,
            status: 'answered',
            testimony: TESTIMONY,
            answeredAt: ANSWERED_AT,
            createdAt: CREATED_AT
        });
    });
});

describe('GET /api/requests viewer relationship', () => {
    const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { algorithm: 'HS256' });

    const getWall = (token) => {
        const req = request(app).get('/api/requests?status=open');
        if (token) req.set('Authorization', `Bearer ${token}`);
        return req;
    };

    let doc;

    beforeEach(async () => {
        await User.create([
            { _id: AUTHOR_ID, displayName: 'Ada', email: 'ada@example.com', password: 'Password1' },
            { _id: ADMIN_ID, displayName: 'Admin', email: 'admin@example.com', password: 'Password1', role: 'admin' }
        ]);
        doc = await PrayerRequest.create({
            body: BODY,
            authorName: 'Ada',
            isAnonymous: false,
            author: AUTHOR_ID,
            status: 'open'
        });
    });

    const wallItem = async (token) => {
        const res = await getWall(token);
        expect(res.status).toBe(200);
        return res.body.requests.find((item) => item.id === doc._id.toString());
    };

    it('omits the author id for a guest and reports no author relationship', async () => {
        const item = await wallItem();

        expect(item.authorName).toBe('Ada');
        expect(item).not.toHaveProperty('author');
        expect(item.viewer).toEqual({ isAuthor: false });
    });

    it('keeps the author id and relationship for the author', async () => {
        const item = await wallItem(tokenFor(AUTHOR_ID));

        expect(item.author).toBe(AUTHOR_ID);
        expect(item.viewer).toEqual({ isAuthor: true });
    });

    it('keeps the author id for an admin without claiming authorship', async () => {
        const item = await wallItem(tokenFor(ADMIN_ID));

        expect(item.author).toBe(AUTHOR_ID);
        expect(item.viewer).toEqual({ isAuthor: false });
    });
});

describe('GET /api/shared/:token', () => {
    it('excludes deleted comments from the shared payload', async () => {
        const doc = await PrayerRequest.create({
            body: BODY,
            authorName: 'Ada',
            isAnonymous: false,
            author: new mongoose.Types.ObjectId(AUTHOR_ID),
            status: 'answered',
            testimony: TESTIMONY,
            answeredAt: ANSWERED_AT,
            shareToken: 'share-token'
        });
        await Comment.create({
            prayerRequest: doc._id,
            authorName: 'Ada',
            body: 'Visible comment'
        });
        await Comment.create({
            prayerRequest: doc._id,
            authorName: 'Ada',
            body: 'Deleted comment',
            isDeleted: true
        });

        const res = await request(app).get('/api/shared/share-token');

        expect(res.status).toBe(200);
        expect(res.body.request).toEqual(JSON.parse(JSON.stringify(sharedView(doc))));
        expect(res.body.comments.map((comment) => comment.body)).toEqual(['Visible comment']);
    });
});
