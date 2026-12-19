const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { toPublicUser } = require('../utils/publicUser');

async function protect(req, res, next) {
  const authorization = req.get('Authorization');
  const match = authorization && authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({ error: 'Authentication required. Provide a Bearer token.' });
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (!payload || typeof payload.sub !== 'string') {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    const user = await User.findById(payload.sub);

    if (!user) {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    req.user = toPublicUser(user);
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired token.' });
    }

    return next(error);
  }
}

module.exports = { protect };
