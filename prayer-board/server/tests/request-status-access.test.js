process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const request = require('supertest');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');
const User = require('../models/User');

const PASSWORD = 'Hidden123';
const EMAIL = 'moderator-check@example.com';

let ip = 0;
const call = (method, path, { token } = {}) => {
    const test = request(app)[method](path).set('X-Forwarded-For', `10.9.0.${++ip}`);
    if (token) test.set('Authorization', `Bearer ${token}`);
    return test;
};

const register = () =>
    call('post', '/api/auth/register').send({
        displayName: 'Moderator Check',
        email: EMAIL,
        password: PASSWORD,
    });

const wallRequest = (overrides = {}) =>
    PrayerRequest.create({ body: 'Please pray for my family.', status: 'open', ...overrides });

describe('GET /api/requests moderation visibility', () => {
    it('serves open requests publicly', async () => {
        await wallRequest({ body: 'Public open request.' });

        const res = await call('get', '/api/requests?status=open');

        expect(res.status).toBe(200);
        expect(res.body.requests.some((r) => r.body === 'Public open request.')).toBe(true);
    });

    it('refuses hidden, archived and all to guests and members', async () => {
        await wallRequest({ body: 'Hidden prayer.', status: 'hidden' });
        const member = (await register()).body.token;

        for (const status of ['hidden', 'archived', 'all']) {
            const guest = await call('get', `/api/requests?status=${status}`);
            const signedIn = await call('get', `/api/requests?status=${status}`, { token: member });
            expect(guest.status, `guest ${status}`).toBe(403);
            expect(signedIn.status, `member ${status}`).toBe(403);
        }
    });

    it('serves hidden requests to an admin', async () => {
        await wallRequest({ body: 'Hidden prayer for admin.', status: 'hidden' });
        const token = (await register()).body.token;
        await User.updateOne({ email: EMAIL }, { role: 'admin' });

        const hidden = await call('get', '/api/requests?status=hidden', { token });
        const all = await call('get', '/api/requests?status=all', { token });

        expect(hidden.status).toBe(200);
        expect(hidden.body.requests.some((r) => r.body === 'Hidden prayer for admin.')).toBe(true);
        expect(all.status).toBe(200);
    });
});
