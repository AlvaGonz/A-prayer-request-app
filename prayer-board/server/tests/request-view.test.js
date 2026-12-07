const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');
const Comment = require('../models/Comment');
const { wallView, sharedView } = require('../services/requestView');

const REQUEST_ID = '507f1f77bcf86cd799439011';
const AUTHOR_ID = '507f191e810c19729de860ea';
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
    it('returns the golden wall shape', () => {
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
            author: AUTHOR_ID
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
            author: null
        });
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
