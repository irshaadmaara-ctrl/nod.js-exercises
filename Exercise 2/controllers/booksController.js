const mongoose = require('mongoose');
const Book = require('../models/Book');

function getBookInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return null;
  }

  const { title, author, publishedYear, genre } = body;

  if (typeof title !== 'string' || !title.trim() ||
      typeof author !== 'string' || !author.trim()) {
    return null;
  }

  return {
    title: title.trim(),
    author: author.trim(),
    publishedYear,
    genre
  };
}

function isValidBookId(id) {
  return mongoose.isObjectIdOrHexString(id);
}

exports.getBooks = async (req, res, next) => {
  try {
    const filter = {};
    const { year } = req.query;

    if (year !== undefined) {
      if (typeof year !== 'string' || !/^\d+$/.test(year) ||
          !Number.isSafeInteger(Number(year))) {
        return res.status(400).json({ error: 'Year must be a valid number.' });
      }

      filter.publishedYear = Number(year);
    }

    const books = await Book.find(filter).sort({ createdAt: -1 });
    return res.json(books);
  } catch (error) {
    return next(error);
  }
};

exports.searchBooksByGenre = async (req, res, next) => {
  try {
    const { genre } = req.query;

    if (typeof genre !== 'string' || !genre.trim()) {
      return res.status(400).json({ error: 'Genre query parameter is required.' });
    }

    const escapedGenre = genre.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const books = await Book.find({
      genre: { $regex: escapedGenre, $options: 'i' }
    }).sort({ title: 1 });

    return res.json(books);
  } catch (error) {
    return next(error);
  }
};

exports.getBookById = async (req, res, next) => {
  try {
    if (!isValidBookId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    return res.json(book);
  } catch (error) {
    return next(error);
  }
};

exports.createBook = async (req, res, next) => {
  try {
    const input = getBookInput(req.body);

    if (!input) {
      return res.status(400).json({ error: 'Title and author are required.' });
    }

    const book = await Book.create(input);
    return res.status(201).json(book);
  } catch (error) {
    return next(error);
  }
};

exports.updateBook = async (req, res, next) => {
  try {
    if (!isValidBookId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const input = getBookInput(req.body);

    if (!input) {
      return res.status(400).json({ error: 'Title and author are required.' });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    book.set(input);
    await book.save();

    return res.json(book);
  } catch (error) {
    return next(error);
  }
};

exports.deleteBook = async (req, res, next) => {
  try {
    if (!isValidBookId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID.' });
    }

    const book = await Book.findByIdAndDelete(req.params.id);

    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
};
