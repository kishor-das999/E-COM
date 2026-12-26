import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import app from '../server/app.js';

test('API health, validation, auth gates, security headers, and rate limits', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(
    () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const root = await fetch(`${baseUrl}/`);
  assert.equal(root.status, 200);
  const rootContentType = root.headers.get('content-type') || '';
  if (rootContentType.includes('application/json')) {
    assert.equal((await root.json()).status, 'ok');
  } else {
    assert.match(rootContentType, /text\/html/);
  }

  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');

  const invalidProductQuery = await fetch(
    `${baseUrl}/api/products?page=0`,
  );
  assert.equal(invalidProductQuery.status, 400);

  const invalidReviewId = await fetch(
    `${baseUrl}/api/products/not-an-id/reviews`,
  );
  assert.equal(invalidReviewId.status, 400);

  const privateCart = await fetch(`${baseUrl}/api/cart`);
  assert.equal(privateCart.status, 401);

  const adminUsers = await fetch(`${baseUrl}/api/admin/users`);
  assert.equal(adminUsers.status, 401);

  const unknownRoute = await fetch(
    `${baseUrl}/api/not-a-route?token=must-not-be-reflected`,
  );
  assert.equal(unknownRoute.status, 404);
  assert.equal(
    (await unknownRoute.json()).message,
    'Route not found.',
  );

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(response.status, 400);
  }

  const limitedRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(limitedRegistration.status, 429);
});
