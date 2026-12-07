process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');

const createRequest = () => PrayerRequest.create({
    body: 'Please pray for peace and healing for my family.',
    shareToken: new mongoose.Types.ObjectId().toString()
});

// Each test uses its own forwarded IP so the limiter's per-IP counter is fresh.
const exhaust = async (path, ip) => {
    let res;
    for (let attempt = 0; attempt < 40; attempt += 1) {
        res = await request(app).post(path).set('X-Forwarded-For', ip);
        if (res.status === 429) return res;
    }
    return res;
};

describe('prayer rate limit on every transport', () => {
    it('limits shared-link prayers', async () => {
        const doc = await createRequest();

        const res = await exhaust(`/api/shared/${doc.shareToken}/pray`, '10.0.0.1');

        expect(res.status).toBe(429);
        expect(res.body).toEqual({ error: 'Please slow down, too many prayer actions' });
    });

    it('limits shared-link unprayers', async () => {
        const doc = await createRequest();

        const res = await exhaust(`/api/shared/${doc.shareToken}/unpray`, '10.0.0.2');

        expect(res.status).toBe(429);
        expect(res.body).toEqual({ error: 'Please slow down, too many prayer actions' });
    });

    it('limits identified unprayers', async () => {
        const doc = await createRequest();

        const res = await exhaust(`/api/requests/${doc._id}/unpray`, '10.0.0.3');

        expect(res.status).toBe(429);
        expect(res.body).toEqual({ error: 'Please slow down, too many prayer actions' });
    });
});
