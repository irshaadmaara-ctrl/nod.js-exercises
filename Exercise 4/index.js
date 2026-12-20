require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const authRouter = require('./routes/auth');
const transactionsRouter = require('./routes/transactions');
const categoriesRouter = require('./routes/categories');
const uploadRouter = require('./routes/upload');
const adminRouter = require('./routes/admin');
const swaggerDocument = require('./swagger');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});
app.use('/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}));

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.use('/auth', authRouter);
app.use('/transactions', transactionsRouter);
app.use('/categories', categoriesRouter);
app.use('/upload', uploadRouter);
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

  if (error.status === 400 || error.name === 'MulterError' ||
      error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ error: error.message });
  }

  console.error('Finance API request failed:', error);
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
  const port = Number(process.env.PORT) || 5000;

  return app.listen(port, () => {
    console.log(`Finance API is running at http://localhost:${port}`);
  });
}

if (require.main === module) {
  startServer().catch(error => {
    console.error('Could not start the Finance API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
