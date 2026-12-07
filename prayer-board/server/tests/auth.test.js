process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const request = require('supertest');
const app = require('../server');

const PASSWORD = 'Original123';
const EMAIL = 'ana@example.com';

const userPayload = (overrides = {}) => ({
    displayName: 'Ana',
    email: EMAIL,
    password: PASSWORD,
    ...overrides
});

let ip = 0;

// One unique client IP per call keeps the auth rate limiter out of these tests.
const authRequest = (method, path, { token, body } = {}) => {
    const test = request(app)[method](path).set('X-Forwarded-For', `10.1.0.${++ip}`);
    if (token) test.set('Authorization', `Bearer ${token}`);
    if (body) test.send(body);
    return test;
};

const register = (overrides = {}) =>
    authRequest('post', '/api/auth/register', { body: userPayload(overrides) });

const login = (password = PASSWORD) =>
    authRequest('post', '/api/auth/login', { body: { email: EMAIL, password } });

describe('Auth API', () => {
    it('returns the same user shape from register, login, me, and profile update', async () => {
        const registered = await register();
        expect(registered.status).toBe(201);

        const { token, user } = registered.body;
        expect(user).toEqual({
            id: expect.any(String),
            displayName: 'Ana',
            email: EMAIL,
            role: 'member'
        });

        const loggedIn = await login();
        expect(loggedIn.body.user).toEqual(user);

        const me = await authRequest('get', '/api/auth/me', { token });
        expect(me.body.user).toEqual(user);

        const updated = await authRequest('patch', '/api/auth/profile', {
            token,
            body: { displayName: 'Ana Maria' }
        });
        expect(updated.body.user).toEqual({ ...user, displayName: 'Ana Maria' });
        expect(updated.body.user).not.toHaveProperty('password');
    });

    it('keeps the password working after a profile update that does not change it', async () => {
        const { body } = await register();

        await authRequest('patch', '/api/auth/profile', {
            token: body.token,
            body: { displayName: 'Ana Maria' }
        });

        expect((await login()).status).toBe(200);
    });

    it('logs in with a password changed through the profile update', async () => {
        const { body } = await register();

        const updated = await authRequest('patch', '/api/auth/profile', {
            token: body.token,
            body: { password: 'Changed123' }
        });
        expect(updated.status).toBe(200);

        expect((await login(PASSWORD)).status).toBe(401);
        expect((await login('Changed123')).status).toBe(200);
    });

    it('returns the same validation messages from register and profile update', async () => {
        const { body } = await register();

        const cases = [
            { payload: { displayName: 'A' }, error: 'Display name must be between 2 and 50 characters' },
            { payload: { email: 'not-an-email' }, error: 'Please provide a valid email address' },
            { payload: { password: 'short' }, error: 'Password must be at least 8 characters' },
            {
                payload: { password: `A1${'a'.repeat(127)}` },
                error: 'Password must not exceed 128 characters'
            },
            {
                payload: { password: 'lowercase1' },
                error: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
            }
        ];

        for (const { payload, error } of cases) {
            const registered = await register(payload);
            const updated = await authRequest('patch', '/api/auth/profile', {
                token: body.token,
                body: payload
            });

            expect(registered.status).toBe(400);
            expect(registered.body.error).toBe(error);
            expect(updated.status).toBe(400);
            expect(updated.body.error).toBe(error);
        }
    });
});
