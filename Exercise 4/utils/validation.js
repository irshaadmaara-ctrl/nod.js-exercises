const { z } = require('zod');

const transactionFields = {
  title: z.string().trim().min(1).max(120),
  amount: z.number().finite().refine(value => value !== 0, 'Amount cannot be zero.'),
  type: z.enum(['income', 'expense']),
  category: z.string().trim().min(1).max(60),
  date: z.string().date()
};

const transactionSchema = z.object(transactionFields).strict().refine(
  value => (value.type === 'income' && value.amount > 0) ||
    (value.type === 'expense' && value.amount < 0),
  { message: 'Income amounts must be positive and expense amounts must be negative.' }
);

const transactionUpdateSchema = z.object({
  title: transactionFields.title.optional(),
  amount: transactionFields.amount.optional(),
  type: transactionFields.type.optional(),
  category: transactionFields.category.optional(),
  date: transactionFields.date.optional()
}).strict().refine(value => Object.keys(value).length > 0, {
  message: 'At least one transaction field must be provided.'
});

const registrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  password: z.string().min(8).max(72),
  role: z.enum(['user', 'admin']).optional()
}).strict();

module.exports = { registrationSchema, transactionSchema, transactionUpdateSchema };
