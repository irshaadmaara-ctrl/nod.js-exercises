const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { toPublicUser } = require('../utils/publicUser');

function getRegistrationInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return null;
  }

  const { name, email, password, role = 'user' } = body;

  if (typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' || password.length < 6 ||
      !['user', 'admin'].includes(role)) {
    return null;
  }

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role
  };
}

exports.register = async (req, res, next) => {
  try {
    const input = getRegistrationInput(req.body);

    if (!input) {
      return res.status(400).json({
        error: 'Name, a valid email, and a password of at least 6 characters are required.'
      });
    }

    const existingUser = await User.findOne({ email: input.email });

    if (existingUser) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(input.password, 12);
    const user = await User.create({
      ...input,
      password: hashedPassword
    });

    return res.status(201).json({
      message: 'User registered successfully.',
      token: generateToken(user._id),
      user: toPublicUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string' ||
        !email.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const passwordMatches = user && await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    return res.json({
      message: 'Login successful.',
      token: generateToken(user._id),
      user: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

exports.getProfile = (req, res) => {
  return res.json({ user: req.user });
};
