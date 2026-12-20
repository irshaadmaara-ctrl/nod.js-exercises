const express = require('express');
const { protect } = require('../middlewares/auth');

const router = express.Router();
const categories = [
  'Food',
  'Housing',
  'Transportation',
  'Utilities',
  'Health',
  'Education',
  'Entertainment',
  'Shopping',
  'Salary',
  'Business',
  'Other'
];

router.get('/', protect, (req, res) => res.json({ categories }));

module.exports = router;
