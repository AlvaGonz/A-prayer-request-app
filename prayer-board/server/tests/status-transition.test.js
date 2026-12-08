process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../server');
const PrayerRequest = require('../models/PrayerRequest');
const User = require('../models/User');
const { applyStatusChange } = require('../modules/statusTransition');
const { wallView } = require('../services/requestView');

const BODY = 'Please pray for peace and healing for my family.';
const TESTIMONY = 'God answered in a way we did not expect.';
const STATUSES = ['open', 'answered', 'archived', 'hidden'];
const ACTOR_KINDS = ['author', 'admin', 'stranger'];

// The transition table as a specification: every legal pair and who may make it.
const LEGAL = [
    { from: 'open', to: 'open', actors: ['author', 'admin'] },
    { from: 'open', to: 'answered', actors: ['author'] },
    { from: 'open', to: 'archived', actors: ['admin'] },
    { from: 'open', to: 'hidden', actors: ['admin'] },
    { from: 'answered', to: 'open', actors: ['author', 'admin'] },
    { from: 'answered', to: 'answered', actors: ['author'] },
    { from: 'answered', to: 'archived', actors: ['admin'] },
    { from: 'answered', to: 'hidden', actors: ['admin'] },
    { from: 'archived', to: 'open', actors: ['admin'] },
    { from: 'archived', to: 'archived', actors: ['admin'] },
    { from: 'archived', to: 'hidden', actors: ['admin'] },
    { from: 'archived', to: 'answered', actors: ['admin'] },
    { from: 'hidden', to: 'open', actors: ['admin'] },
    { from: 'hidden', to: 'hidden', actors: ['admin'] },
    { from: 'hidden', to: 'archived', actors: ['admin'] },
    { from: 'hidden', to: 'answered', actors: ['admin'] }
];

// Moderation restores may only return to open or to an existing answer.
const ILLEGAL = [];

const actorFor = (kind, authorId) => {
    if (kind === 'author') return { _id: new mongoose.Types.ObjectId(authorId), role: 'member' };
    if (kind === 'admin') return { _id: new mongoose.Types.ObjectId(), role: 'admin' };
    return { _id: new mongoose.Types.ObjectId(), role: 'member' };
};

const createDocument = (authorId, status = 'open') =>
    PrayerRequest.create({ body: BODY, author: authorId, status });

describe('status transition table', () => {
    it('covers all sixteen from/to pairs', () => {
        const all = STATUSES.flatMap((from) => STATUSES.map((to) => `${from}->${to}`));
        const covered = [...LEGAL, ...ILLEGAL].map(({ from, to }) => `${from}->${to}`);

        expect(covered.sort()).toEqual(all.sort());
    });

    describe.each(LEGAL)('$from -> $to', ({ from, to, actors }) => {
        it.each(ACTOR_KINDS)('for the %s', async (kind) => {
            const authorId = new mongoose.Types.ObjectId();
            const doc = await createDocument(authorId, from);
            const actor = actorFor(kind, authorId);

            const result = await applyStatusChange(
                doc,
                { status: to, testimony: TESTIMONY },
                actor
            );
            const persisted = await PrayerRequest.findById(doc._id).lean();

            if (actors.includes(kind)) {
                expect(result.ok).toBe(true);
                expect(persisted.status).toBe(to);
                if (to === 'answered') {
                    expect(persisted.testimony).toBe(TESTIMONY);
                    expect(persisted.answeredBy.toString()).toBe(actor._id.toString());
                    expect(persisted.answeredAt).toBeInstanceOf(Date);
                }
            } else {
                expect(result).toEqual({ ok: false, status: 403, error: expect.any(String) });
                expect(persisted.status).toBe(from);
            }
        });
    });

    describe.each(ILLEGAL)('$from -> $to', ({ from, to }) => {
        it.each(['author', 'admin'])('is a 400 for the %s', async (kind) => {
            const authorId = new mongoose.Types.ObjectId();
            const doc = await createDocument(authorId, from);

            const result = await applyStatusChange(
                doc,
                { status: to, testimony: TESTIMONY },
                actorFor(kind, authorId)
            );
            const persisted = await PrayerRequest.findById(doc._id).lean();

            expect(result).toEqual({
                ok: false,
                status: 400,
                error: `Cannot change status from "${from}" to "${to}"`
            });
            expect(persisted.status).toBe(from);
        });

        it('is a 403 for a stranger, from request authority first', async () => {
            const authorId = new mongoose.Types.ObjectId();
            const doc = await createDocument(authorId, from);

            const result = await applyStatusChange(
                doc,
                { status: to, testimony: TESTIMONY },
                actorFor('stranger', authorId)
            );

            expect(result).toEqual({ ok: false, status: 403, error: 'Not authorized' });
        });
    });

    it.each(['bogus', 'OPEN', '', undefined])(
        'returns a 400 for the unknown status %s',
        async (status) => {
            const authorId = new mongoose.Types.ObjectId();
            const doc = await createDocument(authorId);

            const result = await applyStatusChange(doc, { status }, actorFor('author', authorId));
            const persisted = await PrayerRequest.findById(doc._id).lean();

            expect(result).toEqual({ ok: false, status: 400, error: 'Unknown status' });
            expect(persisted.status).toBe('open');
        }
    );

    it('records null testimony when answered without one', async () => {
        const authorId = new mongoose.Types.ObjectId();
        const doc = await createDocument(authorId);

        const result = await applyStatusChange(doc, { status: 'answered' }, actorFor('author', authorId));
        const persisted = await PrayerRequest.findById(doc._id).lean();

        expect(result.ok).toBe(true);
        expect(persisted.testimony).toBeNull();
        expect(persisted.answeredAt).toBeInstanceOf(Date);
        expect(persisted.answeredBy.toString()).toBe(authorId.toString());
    });

    it('preserves testimony and first-answer metadata when re-answering', async () => {
        const authorId = new mongoose.Types.ObjectId();
        const originalAnsweredAt = new Date('2026-01-01T00:00:00.000Z');
        const doc = await PrayerRequest.create({
            body: BODY,
            author: authorId,
            status: 'answered',
            testimony: TESTIMONY,
            answeredAt: originalAnsweredAt,
            answeredBy: authorId
        });

        const result = await applyStatusChange(doc, { status: 'answered' }, actorFor('author', authorId));
        const persisted = await PrayerRequest.findById(doc._id).lean();

        expect(result.ok).toBe(true);
        expect(persisted.testimony).toBe(TESTIMONY);
        expect(persisted.answeredAt.getTime()).toBe(originalAnsweredAt.getTime());
        expect(persisted.answeredBy.toString()).toBe(authorId.toString());
    });

    it('records a new testimony on re-answer without moving the first answer', async () => {
        const authorId = new mongoose.Types.ObjectId();
        const originalAnsweredAt = new Date('2026-01-01T00:00:00.000Z');
        const doc = await PrayerRequest.create({
            body: BODY,
            author: authorId,
            status: 'answered',
            testimony: TESTIMONY,
            answeredAt: originalAnsweredAt,
            answeredBy: authorId
        });

        await applyStatusChange(
            doc,
            { status: 'answered', testimony: 'A later reflection.' },
            actorFor('author', authorId)
        );
        const persisted = await PrayerRequest.findById(doc._id).lean();

        expect(persisted.testimony).toBe('A later reflection.');
        expect(persisted.answeredAt.getTime()).toBe(originalAnsweredAt.getTime());
    });

    it('returns a 400 for testimony longer than 1000 characters', async () => {
        const authorId = new mongoose.Types.ObjectId();
        const doc = await createDocument(authorId);

        const result = await applyStatusChange(
            doc,
            { status: 'answered', testimony: 'a'.repeat(1001) },
            actorFor('author', authorId)
        );

        expect(result).toEqual({
            ok: false,
            status: 400,
            error: 'Testimony must not exceed 1000 characters'
        });
        expect((await PrayerRequest.findById(doc._id).lean()).status).toBe('open');
    });
});

const createUser = (role = 'member') => User.create({
    displayName: role === 'admin' ? 'Admin' : 'Member',
    email: `${new mongoose.Types.ObjectId()}@example.com`,
    password: 'Password123',
    role
});

const tokenFor = (user) =>
    jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { algorithm: 'HS256' });

const patch = (path, token, body) => {
    const req = request(app).patch(path).set('Authorization', `Bearer ${token}`);
    return body === undefined ? req : req.send(body);
};

const statusRoutes = [
    {
        name: 'PATCH /status',
        path: (doc) => `/api/requests/${doc._id}/status`,
        answeredBody: { status: 'answered', testimony: TESTIMONY }
    },
    {
        name: 'PATCH /answer',
        path: (doc) => `/api/requests/${doc._id}/answer`,
        answeredBody: { testimony: TESTIMONY }
    }
];

describe.each(statusRoutes)('$name', (route) => {
    let author;
    let admin;
    let stranger;
    let doc;
    let authorToken;
    let adminToken;
    let strangerToken;

    beforeEach(async () => {
        [author, admin, stranger] = await Promise.all([
            createUser('member'),
            createUser('admin'),
            createUser('member')
        ]);
        doc = await createDocument(author._id);
        authorToken = tokenFor(author);
        adminToken = tokenFor(admin);
        strangerToken = tokenFor(stranger);
    });

    it('answers with the actor, time, and testimony', async () => {
        const res = await patch(route.path(doc), authorToken, route.answeredBody);
        const saved = await PrayerRequest.findById(doc._id);

        expect(res.status).toBe(200);
        expect(res.body.request).toEqual(JSON.parse(JSON.stringify(wallView(saved, author))));
        expect(saved.status).toBe('answered');
        expect(saved.testimony).toBe(TESTIMONY);
        expect(saved.answeredAt).toBeInstanceOf(Date);
        expect(saved.answeredBy.toString()).toBe(author._id.toString());
    });

    it('returns a 403 when an author answers an archived request', async () => {
        doc.status = 'archived';
        await doc.save();

        const res = await patch(route.path(doc), authorToken, route.answeredBody);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'This request is moderated; an admin must restore it first' });
        expect((await PrayerRequest.findById(doc._id).lean()).status).toBe('archived');
    });

    it('returns a 403 for a member who is neither author nor admin', async () => {
        const res = await patch(route.path(doc), strangerToken, route.answeredBody);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Not authorized' });
    });

    it('returns a 403 for an admin who is not the author', async () => {
        const res = await patch(route.path(doc), adminToken, route.answeredBody);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Only the author can mark as answered' });
        expect((await PrayerRequest.findById(doc._id).lean()).status).toBe('open');
    });
});

describe('PATCH /status moderation and validation', () => {
    let author;
    let admin;
    let doc;
    let authorToken;
    let adminToken;

    beforeEach(async () => {
        [author, admin] = await Promise.all([createUser('member'), createUser('admin')]);
        doc = await createDocument(author._id);
        authorToken = tokenFor(author);
        adminToken = tokenFor(admin);
    });

    it('lets an admin hide a request', async () => {
        const res = await patch(`/api/requests/${doc._id}/status`, adminToken, { status: 'hidden' });

        expect(res.status).toBe(200);
        expect(res.body.request.status).toBe('hidden');
        expect((await PrayerRequest.findById(doc._id).lean()).status).toBe('hidden');
    });

    it('returns a 403 when a member tries to hide a request', async () => {
        const res = await patch(`/api/requests/${doc._id}/status`, authorToken, { status: 'hidden' });

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Only admins can hide or archive' });
        expect((await PrayerRequest.findById(doc._id).lean()).status).toBe('open');
    });

    it('returns a 400 for an unknown status instead of a server error', async () => {
        const res = await patch(`/api/requests/${doc._id}/status`, authorToken, { status: 'pending' });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: 'Unknown status' });
        expect((await PrayerRequest.findById(doc._id).lean()).status).toBe('open');
    });

    it('returns a 400 when the status is missing', async () => {
        const res = await patch(`/api/requests/${doc._id}/status`, authorToken);

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: 'Unknown status' });
    });

    it('returns a 403 when an author answers a moderated request', async () => {
        await patch(`/api/requests/${doc._id}/status`, adminToken, { status: 'hidden' });

        const res = await patch(`/api/requests/${doc._id}/status`, authorToken, { status: 'answered' });

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'This request is moderated; an admin must restore it first' });
    });

    it('restoring a moderated answer keeps its testimony and answer metadata', async () => {
        const answeredAt = new Date('2026-01-02T03:04:05.000Z');
        await PrayerRequest.updateOne(
            { _id: doc._id },
            { status: 'hidden', testimony: TESTIMONY, answeredAt, answeredBy: doc.author }
        );

        const res = await patch(`/api/requests/${doc._id}/status`, adminToken, { status: 'answered' });

        expect(res.status).toBe(200);
        const persisted = await PrayerRequest.findById(doc._id).lean();
        expect(persisted.status).toBe('answered');
        expect(persisted.testimony).toBe(TESTIMONY);
        expect(persisted.answeredAt).toEqual(answeredAt);
    });

    it('returns a 400 for a malformed request id', async () => {
        const res = await patch('/api/requests/not-an-object-id/status', authorToken, { status: 'open' });

        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: 'Invalid request ID' });
    });
});
