const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createTestDatabase } = require('./database-helper.cjs');

test('register, login and user-scoped progress sync use independent auth from admin writes', async () => {
  const previousEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_SCHEMA: process.env.DATABASE_SCHEMA,
    ADMIN_API_KEY: process.env.ADMIN_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
  };
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_API_KEY = 'test-admin-secret';

  const { createApp } = require('../dist/app');
  let app;
  let testDatabase;
  try {
    testDatabase = await createTestDatabase();
    process.env.DATABASE_URL = testDatabase.connectionString;
    process.env.DATABASE_SCHEMA = testDatabase.schema;

    app = await createApp();
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    const send = async (path, method = 'GET', body, token) => {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    };

    const credentials = { email: 'Learner@Example.com', password: 'strong-pass-123' };
    const registered = await send('/api/auth/register', 'POST', credentials);
    assert.equal(registered.status, 201);
    assert.equal(registered.body.user.email, 'learner@example.com');
    assert.match(registered.body.token, /^[0-9a-f]{64}$/);
    assert.equal('password_hash' in registered.body, false);

    const duplicate = await send('/api/auth/register', 'POST', {
      ...credentials,
      email: 'learner@example.com',
    });
    assert.equal(duplicate.status, 409);

    const invalidLogin = await send('/api/auth/login', 'POST', {
      email: credentials.email,
      password: 'wrong-password',
    });
    assert.equal(invalidLogin.status, 401);

    const login = await send('/api/auth/login', 'POST', {
      email: credentials.email,
      password: credentials.password,
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.id, registered.body.user.id);

    assert.equal((await send('/api/progress')).status, 401);
    assert.equal((await send('/api/progress', 'GET', undefined, 'invalid-token')).status, 401);
    const localProgress = {
      progress: [
        { lessonId: 'intro', promptId: 'yourself', status: 'spoke', updatedAt: '2026-11-30T08:00:00.000Z' },
        { lessonId: 'intro', promptId: 'why-role', status: 'review', updatedAt: '2026-11-30T08:01:00.000Z' },
      ],
    };
    const saved = await send('/api/progress', 'PUT', localProgress, login.body.token);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.length, 2);
    assert.deepEqual(
      saved.body.map(({ lessonId, promptId, status }) => ({ lessonId, promptId, status })),
      [
        { lessonId: 'intro', promptId: 'why-role', status: 'review' },
        { lessonId: 'intro', promptId: 'yourself', status: 'spoke' },
      ],
    );

    const downloaded = await send('/api/progress', 'GET', undefined, login.body.token);
    assert.equal(downloaded.status, 200);
    assert.equal(downloaded.body[0].updatedAt, '2026-11-30T08:01:00.000Z');
    const staleWrite = await send('/api/progress', 'PUT', {
      progress: [{
        lessonId: 'intro',
        promptId: 'yourself',
        status: 'review',
        updatedAt: '2026-11-29T08:00:00.000Z',
      }],
    }, login.body.token);
    assert.equal(staleWrite.body.find((item) => item.promptId === 'yourself').status, 'spoke');
    assert.equal(
      (await send('/api/progress', 'PUT', {
        progress: [{ lessonId: 'intro', promptId: 'yourself', status: 'invalid' }],
      }, login.body.token)).status,
      400,
    );

    const anotherUser = await send('/api/auth/register', 'POST', {
      email: 'another@example.com',
      password: 'another-password',
    });
    assert.equal(anotherUser.status, 201);
    assert.deepEqual(
      await send('/api/progress', 'GET', undefined, anotherUser.body.token),
      { status: 200, body: [] },
    );

    assert.deepEqual(
      await send('/api/progress', 'DELETE', undefined, login.body.token),
      { status: 200, body: { deleted: true } },
    );
    assert.deepEqual(
      await send('/api/progress', 'GET', undefined, login.body.token),
      { status: 200, body: [] },
    );

    assert.equal((await send('/api/lessons', 'POST', {})).status, 401);
  } finally {
    try {
      if (app) await app.close();
    } finally {
      try {
        if (testDatabase) await testDatabase.cleanup();
      } finally {
        for (const [key, value] of Object.entries(previousEnv)) {
          if (value === undefined) delete process.env[key];
          else process.env[key] = value;
        }
      }
    }
  }
});
