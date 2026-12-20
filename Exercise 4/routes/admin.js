const express = require('express');
const adminController = require('../controllers/adminController');
const { protect } = require('../middlewares/auth');
const { authorize } = require('../middlewares/authorize');

const router = express.Router();
router.get('/overview', protect, authorize('admin'), adminController.overview);

module.exports = router;
