require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const booksRouter = require('./routes/books');

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(express.json());
app.use('/books', booksRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: error.message });
  }

  console.error('Books API request failed:', error);
  return res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required. Set it in the .env file.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  return app.listen(PORT, () => {
    console.log(`Books API is running at http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch(error => {
    console.error('Could not start the Books API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
