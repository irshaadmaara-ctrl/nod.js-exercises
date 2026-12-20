const jwt = require('jsonwebtoken');

function generateToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required to issue authentication tokens.');
  }

  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(userId),
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  });
}

module.exports = generateToken;
