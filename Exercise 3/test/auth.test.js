const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { after, before, test } = require('node:test');

process.env.JWT_SECRET = 'test-secret-with-enough-entropy';

const User = require('../models/User');
const { app } = require('../index');

const originalFindOne = User.findOne;
const originalFindById = User.findById;
const originalCreate = User.create;
const users = [];
let nextId = 1;
let server;
let baseUrl;

User.findOne = async ({ email }) => users.find(user => user.email === email) || null;
User.findById = async id => users.find(user => user._id === String(id)) || null;
User.create = async input => {
  const user = { ...input, _id: String(nextId++) };
  users.push(user);
  return user;
};

before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  User.findOne = originalFindOne;
  User.findById = originalFindById;
  User.create = originalCreate;

  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
});

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, options);
}

function jsonBody(body) {
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  };
}

test('registers a user with a hashed password and default role', async () => {
  const response = await request('/auth/register', {
    method: 'POST',
    ...jsonBody({ name: 'Ayaan', email: 'AYAAN@example.com', password: 'secret123' })
  });
  const data = await response.json();

  assert.equal(response.status, 201);
  assert.equal(data.user.role, 'user');
  assert.equal(data.user.email, 'ayaan@example.com');
  assert.equal(Object.hasOwn(data.user, 'password'), false);
  assert.notEqual(users[0].password, 'secret123');
  assert.equal(await bcrypt.compare('secret123', users[0].password), true);
  assert.equal(jwt.verify(data.token, process.env.JWT_SECRET).sub, data.user.id);
});

test('rejects duplicate email addresses and invalid registration data', async () => {
  const duplicate = await request('/auth/register', {
    method: 'POST',
    ...jsonBody({ name: 'Another', email: 'ayaan@example.com', password: 'secret123' })
  });
  const invalid = await request('/auth/register', {
    method: 'POST',
    ...jsonBody({ name: 'No Password', email: 'no-password@example.com', password: 'x' })
  });

  assert.equal(duplicate.status, 409);
  assert.equal(invalid.status, 400);
});

test('logs in only when the password matches', async () => {
  const success = await request('/auth/login', {
    method: 'POST',
    ...jsonBody({ email: 'ayaan@example.com', password: 'secret123' })
  });
  const failure = await request('/auth/login', {
    method: 'POST',
    ...jsonBody({ email: 'ayaan@example.com', password: 'incorrect' })
  });

  assert.equal(success.status, 200);
  assert.equal(failure.status, 401);
});

test('protects profile and admin dashboard by token and role', async () => {
  const userToken = jwt.sign({ sub: '1' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const userProfile = await request('/auth/profile', {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  const missingToken = await request('/auth/profile');
  const denied = await request('/admin/dashboard', {
    headers: { Authorization: `Bearer ${userToken}` }
  });

  const admin = await request('/auth/register', {
    method: 'POST',
    ...jsonBody({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'secret123',
      role: 'admin'
    })
  });
  const adminData = await admin.json();
  const dashboard = await request('/admin/dashboard', {
    headers: { Authorization: `Bearer ${adminData.token}` }
  });

  assert.equal(userProfile.status, 200);
  assert.equal(missingToken.status, 401);
  assert.equal(denied.status, 403);
  assert.deepEqual(await denied.json(), {
    message: 'Access denied: Requires one of [admin]'
  });
  assert.equal(dashboard.status, 200);
  assert.match((await dashboard.json()).message, /Welcome to the admin dashboard/);
});
