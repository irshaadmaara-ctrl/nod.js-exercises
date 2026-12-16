const assert = require('node:assert/strict');
const { test } = require('node:test');
const Book = require('./Book');

test('requires title and author', async () => {
  await assert.rejects(new Book().validate(), error => {
    assert.equal(error.name, 'ValidationError');
    assert.ok(error.errors.title);
    assert.ok(error.errors.author);
    return true;
  });
});

test('allows publishedYear and genre to be omitted', async () => {
  const book = new Book({
    title: 'The Pragmatic Programmer',
    author: 'David Thomas'
  });

  await assert.doesNotReject(book.validate());
});
