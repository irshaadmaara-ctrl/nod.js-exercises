const express = require('express');
const transactionsController = require('../controllers/transactionsController');
const { protect } = require('../middlewares/auth');

const router = express.Router();
router.use(protect);
router.get('/monthly-summary', transactionsController.monthlySummary);
router.post('/', transactionsController.create);
router.get('/', transactionsController.list);
router.put('/:id', transactionsController.update);
router.delete('/:id', transactionsController.remove);

module.exports = router;
