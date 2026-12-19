require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const authRouter = require('./routes/auth');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(express.json());
app.use('/auth', authRouter);
app.use('/admin', adminRouter);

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

  console.error('Auth API request failed:', error);
  return res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required. Set it in the .env file.');
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required. Set it in the .env file.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  return app.listen(PORT, () => {
    console.log(`Auth API is running at http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch(error => {
    console.error('Could not start the Auth API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
