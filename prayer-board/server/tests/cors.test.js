const request = require('supertest');
const app = require('../server');

describe('CORS preflight', () => {
    it('allows the guest identity header', async () => {
        const res = await request(app)
            .options('/api/requests')
            .set('Origin', 'http://localhost:5173')
            .set('Access-Control-Request-Method', 'GET')
            .set('Access-Control-Request-Headers', 'x-guest-id');

        expect(res.status).toBe(204);
        expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
        expect(res.headers['access-control-allow-headers']).toMatch(/x-guest-id/i);
    });
});
