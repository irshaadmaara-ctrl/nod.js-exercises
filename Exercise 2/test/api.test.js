const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { app } = require('../index');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
});

test('rejects a book without title and author', async () => {
  const response = await fetch(`${baseUrl}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Title and author are required.'
  });
});

test('validates year filters before querying MongoDB', async () => {
  const response = await fetch(`${baseUrl}/books?year=not-a-year`);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Year must be a valid number.'
  });
});

test('validates genre search before querying MongoDB', async () => {
  const response = await fetch(`${baseUrl}/books/search`);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Genre query parameter is required.'
  });
});

test('rejects malformed book IDs', async () => {
  const response = await fetch(`${baseUrl}/books/not-an-object-id`);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Invalid book ID.'
  });
});
