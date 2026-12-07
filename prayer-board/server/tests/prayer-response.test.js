const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');
const { recordPrayerResponse } = require('../services/prayerResponse');

const PRAY_MESSAGE = 'Your prayer has been noted. Thank you for lifting this up.';
const UNPRAY_MESSAGE = 'Praise removed.';
const BODY = 'Please pray for peace and healing for my family.';

const createRequest = (overrides = {}) => PrayerRequest.create({
    body: BODY,
    shareToken: new mongoose.Types.ObjectId().toString(),
    ...overrides
});

const transports = [
    {
        name: 'identified route',
        target: (doc) => doc._id.toString(),
        missingTarget: () => new mongoose.Types.ObjectId().toString(),
        prayPath: (target) => `/api/requests/${target}/pray`,
        unprayPath: (target) => `/api/requests/${target}/unpray`
    },
    {
        name: 'shared-token route',
        target: (doc) => doc.shareToken,
        missingTarget: () => 'no-such-token',
        prayPath: (target) => `/api/shared/${target}/pray`,
        unprayPath: (target) => `/api/shared/${target}/unpray`
    }
];

describe.each(transports)('prayer response over the $name', (transport) => {
    const pray = (doc) => request(app).post(transport.prayPath(transport.target(doc)));
    const unpray = (doc) => request(app).post(transport.unprayPath(transport.target(doc)));

    it('records a prayer and returns the updated count', async () => {
        const doc = await createRequest({ prayedCount: 2 });

        const res = await pray(doc);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ prayedCount: 3, message: PRAY_MESSAGE });
        expect((await PrayerRequest.findById(doc._id).lean()).prayedCount).toBe(3);
    });

    it('removes a prayer and returns the updated count', async () => {
        const doc = await createRequest({ prayedCount: 2 });

        const res = await unpray(doc);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ prayedCount: 1, message: UNPRAY_MESSAGE });
        expect((await PrayerRequest.findById(doc._id).lean()).prayedCount).toBe(1);
    });

    it('clamps the count at zero', async () => {
        const doc = await createRequest({ prayedCount: 0 });

        const res = await unpray(doc);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ prayedCount: 0, message: UNPRAY_MESSAGE });
        expect((await PrayerRequest.findById(doc._id).lean()).prayedCount).toBe(0);
    });

    it('rejects an unknown request', async () => {
        const res = await request(app).post(transport.prayPath(transport.missingTarget()));

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Request not found' });
    });

    it('rejects a deleted request', async () => {
        const doc = await createRequest({ isDeleted: true });

        const res = await pray(doc);

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Request not found' });
    });
});

describe('recordPrayerResponse concurrency', () => {
    it('adds two parallel prayers to the same request', async () => {
        const doc = await createRequest({ prayedCount: 0 });
        const id = doc._id.toString();

        const results = await Promise.all([
            recordPrayerResponse({ id }, 'pray'),
            recordPrayerResponse({ id }, 'pray')
        ]);

        expect(results.map((result) => result.prayedCount).sort()).toEqual([1, 2]);
        expect((await PrayerRequest.findById(doc._id).lean()).prayedCount).toBe(2);
    });
});

describe('identified prayer route validation', () => {
    it('rejects a malformed request id', async () => {
        const res = await request(app).post('/api/requests/not-an-object-id/pray');

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: 'Invalid request ID' });
    });
});
