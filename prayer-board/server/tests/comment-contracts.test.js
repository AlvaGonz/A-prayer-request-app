const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');
const Comment = require('../models/Comment');

const createRequest = (overrides = {}) =>
    PrayerRequest.create({ body: 'Please pray for my family.', ...overrides });

describe('comment list contract', () => {
    it('returns 404 for a missing request', async () => {
        const res = await request(app).get(`/api/requests/${new mongoose.Types.ObjectId()}/comments`);
        expect(res.status).toBe(404);
    });

    it('returns 404 for a deleted request', async () => {
        const doc = await createRequest({ isDeleted: true });
        const res = await request(app).get(`/api/requests/${doc._id}/comments`);
        expect(res.status).toBe(404);
    });

    it('returns an empty list for a request with no comments', async () => {
        const doc = await createRequest();
        const res = await request(app).get(`/api/requests/${doc._id}/comments`);
        expect(res.status).toBe(200);
        expect(res.body.comments ?? res.body).toEqual([]);
    });
});

describe('comment author name contract', () => {
    it('rejects a new comment whose author name exceeds 50 characters', async () => {
        const doc = await createRequest();
        const comment = new Comment({
            prayerRequest: doc._id,
            body: 'A comment.',
            authorName: 'x'.repeat(51),
        });

        await expect(comment.save()).rejects.toThrow();
    });

    it('still reads a pre-existing longer author name', async () => {
        const doc = await createRequest();
        const inserted = await Comment.collection.insertOne({
            prayerRequest: doc._id,
            body: 'Legacy comment.',
            authorName: 'y'.repeat(60),
            isDeleted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        const found = await Comment.findById(inserted.insertedId);
        expect(found.authorName).toHaveLength(60);
    });
});
