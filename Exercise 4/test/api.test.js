const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { after, before, test } = require('node:test');

process.env.JWT_SECRET = 'test-secret-with-enough-entropy';

const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { app } = require('../index');

const originals = {
  findOne: User.findOne,
  findById: User.findById,
  create: User.create,
  transactionCreate: Transaction.create,
  transactionFind: Transaction.find,
  transactionFindOne: Transaction.findOne,
  transactionFindOneAndDelete: Transaction.findOneAndDelete,
  aggregate: Transaction.aggregate
};
const users = [];
const transactions = [];
let server;
let baseUrl;

User.findOne = async ({ email }) => users.find(user => user.email === email) || null;
User.findById = async id => users.find(user => String(user._id) === String(id)) || null;
User.create = async input => {
  const user = { ...input, _id: new mongoose.Types.ObjectId() };
  users.push(user);
  return user;
};
Transaction.create = async input => {
  const transaction = {
    ...input,
    _id: new mongoose.Types.ObjectId(),
    createdAt: new Date(),
    set(values) { Object.assign(this, values); },
    async save() { return this; }
  };
  transactions.push(transaction);
  return transaction;
};
Transaction.find = filter => ({
  sort: async () => transactions.filter(item =>
    String(item.userId) === String(filter.userId) &&
    (!filter.type || item.type === filter.type) &&
    (!filter.category || item.category === filter.category))
});
Transaction.findOne = async filter => transactions.find(item =>
  String(item._id) === String(filter._id) &&
  String(item.userId) === String(filter.userId)) || null;
Transaction.findOneAndDelete = async filter => {
  const index = transactions.findIndex(item =>
    String(item._id) === String(filter._id) &&
    String(item.userId) === String(filter.userId));
  return index < 0 ? null : transactions.splice(index, 1)[0];
};
Transaction.aggregate = async pipeline => {
  const match = pipeline[0].$match;
  const eligible = transactions.filter(item =>
    String(item.userId) === String(match.userId) &&
    item.date >= match.date.$gte &&
    item.date < match.date.$lt);
  const totals = new Map();
  for (const item of eligible) {
    const key = `${item.category}:${item.type}`;
    totals.set(key, (totals.get(key) || 0) + Math.abs(item.amount));
  }
  return Array.from(totals, ([key, amount]) => {
    const [category, type] = key.split(':');
    return { _id: { category, type }, amount };
  });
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
  User.findOne = originals.findOne;
  User.findById = originals.findById;
  User.create = originals.create;
  Transaction.create = originals.transactionCreate;
  Transaction.find = originals.transactionFind;
  Transaction.findOne = originals.transactionFindOne;
  Transaction.findOneAndDelete = originals.transactionFindOneAndDelete;
  Transaction.aggregate = originals.aggregate;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

async function request(path, options = {}) {
  return fetch(`${baseUrl}${path}`, options);
}

function jsonBody(body) {
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

test('registers user with hashed password and never grants public admin role', async () => {
  const response = await request('/auth/register', {
    method: 'POST',
    ...jsonBody({ name: 'Ayaan', email: 'AYAAN@example.com', password: 'secret123', role: 'admin' })
  });
  const data = await response.json();

  assert.equal(response.status, 201);
  assert.equal(data.user.role, 'user');
  assert.equal(data.user.email, 'ayaan@example.com');
  assert.equal(Object.hasOwn(data.user, 'password'), false);
  assert.equal(await bcrypt.compare('secret123', users[0].password), true);
  assert.equal(jwt.verify(data.token, process.env.JWT_SECRET).sub, data.user.id);
});

test('validates sign conventions and scopes transaction reads to the authenticated user', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    ...jsonBody({ email: 'ayaan@example.com', password: 'secret123' })
  });
  const { token } = await login.json();
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const invalid = await request('/transactions', {
    method: 'POST',
    headers,
    body: JSON.stringify({ title: 'Wrong sign', amount: -50, type: 'income', category: 'Salary', date: '2025-05-27' })
  });
  const created = await request('/transactions', {
    method: 'POST',
    headers,
    body: JSON.stringify({ title: 'Groceries', amount: -50, type: 'expense', category: 'Food', date: '2025-05-27' })
  });
  const list = await request('/transactions', { headers: { Authorization: `Bearer ${token}` } });
  const invalidFilter = await request('/transactions?type=invalid', {
    headers: { Authorization: `Bearer ${token}` }
  });

  assert.equal(invalid.status, 400);
  assert.equal(created.status, 201);
  assert.equal((await list.json()).transactions.length, 1);
  assert.equal(invalidFilter.status, 400);
});

test('requires authentication and validates monthly summary format', async () => {
  const unauthenticated = await request('/transactions/monthly-summary');
  const token = jwt.sign({ sub: String(users[0]._id) }, process.env.JWT_SECRET);
  const badMonth = await request('/transactions/monthly-summary?month=2025-13', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const validMonth = await request('/transactions/monthly-summary?month=2025-05', {
    headers: { Authorization: `Bearer ${token}` }
  });

  assert.equal(unauthenticated.status, 401);
  assert.equal(badMonth.status, 400);
  const summary = await validMonth.json();
  assert.equal(validMonth.status, 200);
  assert.equal(summary.totalSpent, 50);
  assert.equal(summary.categories[0].category, 'Food');
});

test('updates and deletes only transactions owned by the authenticated user', async () => {
  const login = await request('/auth/login', {
    method: 'POST',
    ...jsonBody({ email: 'ayaan@example.com', password: 'secret123' })
  });
  const { token } = await login.json();
  const transaction = transactions[0];
  const update = await request(`/transactions/${transaction._id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Market shopping' })
  });
  const otherUserId = new mongoose.Types.ObjectId();
  users.push({
    _id: otherUserId,
    name: 'Other user',
    email: 'other@example.com',
    password: 'unused',
    role: 'user'
  });
  const forbiddenUpdate = await request(`/transactions/${transaction._id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${jwt.sign({ sub: String(otherUserId) }, process.env.JWT_SECRET)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Not yours' })
  });
  const remove = await request(`/transactions/${transaction._id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });

  assert.equal(update.status, 200);
  assert.equal((await update.json()).transaction.title, 'Market shopping');
  assert.equal(forbiddenUpdate.status, 404);
  assert.equal(remove.status, 200);
});

test('serves interactive API documentation', async () => {
  const response = await request('/docs/');

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(await response.text(), /swagger/i);
});
