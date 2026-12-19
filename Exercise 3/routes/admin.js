const express = require('express');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');

const router = express.Router();

router.get('/dashboard', protect, authorize('admin'), (req, res) => {
  return res.json({ message: `Welcome to the admin dashboard, ${req.user.name}!` });
});

module.exports = router;
