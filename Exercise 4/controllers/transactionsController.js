const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const { transactionSchema, transactionUpdateSchema } = require('../utils/validation');

function transactionInput(input) {
  return {
    ...input,
    date: input.date ? new Date(`${input.date}T00:00:00.000Z`) : undefined
  };
}

exports.create = async (req, res, next) => {
  const parsed = transactionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  try {
    const transaction = await Transaction.create({
      ...transactionInput(parsed.data),
      userId: req.user.id
    });
    return res.status(201).json({ transaction });
  } catch (error) {
    return next(error);
  }
};

exports.list = async (req, res, next) => {
  if (req.query.type !== undefined && !['income', 'expense'].includes(req.query.type)) {
    return res.status(400).json({ error: 'type must be income or expense.' });
  }
  if (req.query.category !== undefined &&
      (typeof req.query.category !== 'string' || !req.query.category.trim())) {
    return res.status(400).json({ error: 'category must be a non-empty string.' });
  }

  try {
    const filter = { userId: req.user.id };
    if (req.query.type !== undefined) {
      filter.type = req.query.type;
    }
    if (req.query.category !== undefined) {
      filter.category = req.query.category.trim();
    }

    const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 });
    return res.json({ transactions });
  } catch (error) {
    return next(error);
  }
};

exports.monthlySummary = async (req, res, next) => {
  const month = typeof req.query.month === 'string'
    ? req.query.month
    : new Date().toISOString().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({ error: 'month must use YYYY-MM format.' });
  }

  try {
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    const groups = await Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id), date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          amount: { $sum: { $abs: '$amount' } }
        }
      },
      { $sort: { '_id.category': 1, '_id.type': 1 } }
    ]);

    const categories = groups.map(group => ({
      category: group._id.category,
      type: group._id.type,
      total: group.amount
    }));
    return res.json({
      month,
      totalIncome: categories
        .filter(item => item.type === 'income')
        .reduce((sum, item) => sum + item.total, 0),
      totalSpent: categories
        .filter(item => item.type === 'expense')
        .reduce((sum, item) => sum + item.total, 0),
      categories
    });
  } catch (error) {
    return next(error);
  }
};

exports.update = async (req, res, next) => {
  const parsed = transactionUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  try {
    const existing = await Transaction.findOne({ _id: req.params.id, userId: req.user.id });
    if (!existing) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }

    const merged = {
      title: parsed.data.title ?? existing.title,
      amount: parsed.data.amount ?? existing.amount,
      type: parsed.data.type ?? existing.type,
      category: parsed.data.category ?? existing.category,
      date: parsed.data.date ?? new Date(existing.date).toISOString().slice(0, 10)
    };
    const validated = transactionSchema.safeParse(merged);
    if (!validated.success) {
      return res.status(400).json({ error: validated.error.issues[0].message });
    }

    existing.set(transactionInput(validated.data));
    await existing.save();
    return res.json({ transaction: existing });
  } catch (error) {
    return next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found.' });
    }
    return res.json({ message: 'Transaction deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};
