// The teams router behind a stand-in for requireAuth. Only the answers that
// come BEFORE any SQL are checked here (bad ids and bodies -> 400), so the
// test needs no database. The full flow is covered by Postman.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import teamsRouter from '../routes/teams.js';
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
    app.use('/api/teams', teamsRouter);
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

test('POST /api/teams without a name -> 400 with an errors list', async () => {
    const res = await send('POST', '/', { description: 'no name' });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body, { errors: ['name is required'] });
});

test('POST /api/teams with an unknown field -> 400', async () => {
    const res = await send('POST', '/', { name: 'Web team', owner_id: 9 });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.errors, ['owner_id is not an allowed field']);
});

test('a teamId that is not a positive integer -> 400 on GET, PUT and DELETE', async () => {
    for (const method of ['GET', 'PUT', 'DELETE']) {
        for (const id of ['abc', '0', '1.5']) {
            const body = method === 'PUT' ? { name: 'Web team' } : undefined;
            const res = await send(method, `/${id}`, body);
            assert.equal(res.status, 400, `${method} /${id}`);
            assert.deepEqual(res.body, { errors: ['teamId must be a positive integer'] });
        }
    }
});

test('PUT /api/teams/:teamId with a name over 60 characters -> 400', async () => {
    const res = await send('PUT', '/1', { name: 'x'.repeat(61) });
    assert.equal(res.status, 400);
    assert.deepEqual(res.body.errors, ['name must be at most 60 characters']);
});
