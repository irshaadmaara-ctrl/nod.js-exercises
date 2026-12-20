const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { toPublicUser } = require('../utils/publicUser');
const { registrationSchema } = require('../utils/validation');

exports.register = async (req, res, next) => {
  const parsed = registrationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  try {
    const input = {
      ...parsed.data,
      email: parsed.data.email.trim().toLowerCase()
    };
    const existingUser = await User.findOne({ email: input.email });
    if (existingUser) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const user = await User.create({
      ...input,
      password: await bcrypt.hash(input.password, 12),
      role: 'user'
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
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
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

exports.getProfile = (req, res) => res.json({ user: req.user });
