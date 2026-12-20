const Transaction = require('../models/Transaction');
const User = require('../models/User');

exports.overview = async (req, res, next) => {
  try {
    const [totalUsers, categories] = await Promise.all([
      User.countDocuments(),
      Transaction.aggregate([
        { $match: { type: 'expense' } },
        { $group: { _id: '$category', total: { $sum: { $abs: '$amount' } } } },
        { $sort: { total: -1 } },
        { $limit: 5 }
      ])
    ]);
    const totalTransactions = await Transaction.countDocuments();
    return res.json({
      totalUsers,
      totalTransactions,
      topSpendingCategories: categories.map(item => ({
        category: item._id,
        totalSpent: item.total
      }))
    });
  } catch (error) {
    return next(error);
  }
};
