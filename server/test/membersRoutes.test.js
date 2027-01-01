// The members router behind a stand-in for requireAuth. Only the answers
// that come BEFORE any SQL are checked here (bad ids and bodies -> 400), so
// the test needs no database. 404, 409 and the happy paths are in Postman.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import membersRouter from '../routes/members.js';
import { errorHandler } from '../middleware/errors.js';
import { pool } from '../db.js';

let server;
let baseUrl;

before(async () => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.user = { id: 2, role: 'user' };
        next();
    });
    app.use('/api/teams/:teamId/members', membersRouter);
    app.use(errorHandler);
    await new Promise((resolve) => {
        server = app.listen(0, resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}/api/teams`;
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
});

const send = async (method, path, body) => {
    const res = await fetch(baseUrl + path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
};

test('POST members without an email -> 400', async () => {
    const res = await send('POST', '/1/members', { role: 'member' });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { errors: ['email is required'] });
});

test('POST members with a bad email and an unknown role -> 400 with both errors', async () => {
    const res = await send('POST', '/1/members', { email: 'not-an-email', role: 'owner' });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.errors, [
        'email must be a valid email address',
        'role must be one of: manager, member',
    ]);
});

test('PATCH a member without a role -> 400', async () => {
    const res = await send('PATCH', '/1/members/3', {});
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { errors: ['role is required'] });
});

test('PATCH a member with a system role instead of a team role -> 400', async () => {
    const res = await send('PATCH', '/1/members/3', { role: 'admin' });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.errors, ['role must be one of: manager, member']);
});

test('a teamId or userId that is not a positive integer -> 400 on every route', async () => {
    const cases = [
        ['POST', '/abc/members', { email: 'dana@teamboard.dev' }, ['teamId must be a positive integer']],
        ['PATCH', '/1/members/0', { role: 'member' }, ['userId must be a positive integer']],
        ['DELETE', '/1/members/x', undefined, ['userId must be a positive integer']],
        ['DELETE', '/0/members/1.5', undefined, ['teamId must be a positive integer', 'userId must be a positive integer']],
    ];
    for (const [method, path, body, errors] of cases) {
        const res = await send(method, path, body);
        assert.equal(res.status, 400, `${method} ${path}`);
        assert.deepEqual(res.body, { errors }, `${method} ${path}`);
    }
});
