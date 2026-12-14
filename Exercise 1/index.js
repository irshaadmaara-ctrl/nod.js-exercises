const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

let books = [
  { id: 1, title: 'Atomic Habits', author: 'James Clear' },
  { id: 2, title: 'Deep Work', author: 'Cal Newport' }
];

app.get('/books', (req, res) => {
  res.json(books);
});

app.get('/books/search', (req, res) => {
  const author = req.query.author;

  if (typeof author !== 'string' || !author.trim()) {
    return res.status(400).json({ error: 'The author query parameter is required.' });
  }

  const matchingBooks = books.filter(book =>
    book.author.toLowerCase().includes(author.trim().toLowerCase())
  );

  res.json(matchingBooks);
});

app.get('/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find(book => book.id === id);

  if (!Number.isInteger(id) || !book) {
    return res.status(404).json({ error: 'Book not found.' });
  }

  res.json(book);
});

app.post('/books', (req, res) => {
  const { title, author } = req.body;

  if (typeof title !== 'string' || !title.trim() ||
      typeof author !== 'string' || !author.trim()) {
    return res.status(400).json({ error: 'Title and author are required.' });
  }

  const book = {
    id: books.length ? Math.max(...books.map(book => book.id)) + 1 : 1,
    title: title.trim(),
    author: author.trim()
  };

  books.push(book);
  res.status(201).json(book);
});

app.put('/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find(book => book.id === id);

  if (!Number.isInteger(id) || !book) {
    return res.status(404).json({ error: 'Book not found.' });
  }

  const { title, author } = req.body;

  if (typeof title !== 'string' || !title.trim() ||
      typeof author !== 'string' || !author.trim()) {
    return res.status(400).json({ error: 'Title and author are required.' });
  }

  book.title = title.trim();
  book.author = author.trim();
  res.json(book);
});

app.delete('/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const bookIndex = books.findIndex(book => book.id === id);

  if (!Number.isInteger(id) || bookIndex === -1) {
    return res.status(404).json({ error: 'Book not found.' });
  }

  books.splice(bookIndex, 1);
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Server is running at <http://localhost>:${PORT}`);
});