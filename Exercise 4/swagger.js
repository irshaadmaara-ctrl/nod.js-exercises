const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Personal Finance Tracker API',
    version: '1.0.0',
    description: 'API for managing personal income, expenses, and profile pictures.'
  },
  servers: [
    { url: 'http://localhost:5000', description: 'Local development' },
    ...(process.env.RENDER_EXTERNAL_URL
      ? [{ url: process.env.RENDER_EXTERNAL_URL, description: 'Render deployment' }]
      : [])
  ],
  tags: [
    { name: 'Auth' },
    { name: 'Transactions' },
    { name: 'Categories' },
    { name: 'Upload' },
    { name: 'Admin' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      TransactionInput: {
        type: 'object',
        required: ['title', 'amount', 'type', 'category', 'date'],
        properties: {
          title: { type: 'string', example: 'Groceries' },
          amount: { type: 'number', example: -50, description: 'Expenses are negative; income is positive.' },
          type: { type: 'string', enum: ['income', 'expense'] },
          category: { type: 'string', example: 'Food' },
          date: { type: 'string', format: 'date', example: '2025-05-27' }
        }
      },
      TransactionUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          title: { type: 'string', maxLength: 120 },
          amount: { type: 'number', not: { enum: [0] } },
          type: { type: 'string', enum: ['income', 'expense'] },
          category: { type: 'string', maxLength: 60 },
          date: { type: 'string', format: 'date' }
        }
      }
    }
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a user',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string' }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 } } } } }
        },
        responses: { 201: { description: 'User registered and token issued.' }, 400: { description: 'Invalid input.' }, 409: { description: 'Email already registered.' } }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } } } } },
        responses: { 200: { description: 'Login successful.' }, 401: { description: 'Invalid credentials.' } }
      }
    },
    '/auth/profile': {
      get: { tags: ['Auth'], summary: 'Get current profile', security: [{ bearerAuth: [] }], responses: { 200: { description: 'User profile.' }, 401: { description: 'Authentication required.' } } }
    },
    '/transactions': {
      get: {
        tags: ['Transactions'], summary: 'List current user transactions', security: [{ bearerAuth: [] }],
        parameters: [{ in: 'query', name: 'type', schema: { type: 'string', enum: ['income', 'expense'] } }, { in: 'query', name: 'category', schema: { type: 'string' } }],
        responses: { 200: { description: 'Transactions.' } }
      },
      post: {
        tags: ['Transactions'], summary: 'Create a transaction', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/TransactionInput' } } } },
        responses: { 201: { description: 'Transaction created.' }, 400: { description: 'Invalid transaction.' } }
      }
    },
    '/transactions/monthly-summary': {
      get: {
        tags: ['Transactions'], summary: 'Get monthly income and spending totals', security: [{ bearerAuth: [] }],
        parameters: [{ in: 'query', name: 'month', schema: { type: 'string', pattern: '^\\d{4}-(0[1-9]|1[0-2])$' }, description: 'Month in YYYY-MM format; defaults to current month.' }],
        responses: { 200: { description: 'Monthly totals by category and transaction type.' }, 400: { description: 'Invalid month.' } }
      }
    },
    '/transactions/{id}': {
      put: {
        tags: ['Transactions'], summary: 'Update a transaction', security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/TransactionUpdate' } } } },
        responses: { 200: { description: 'Transaction updated.' }, 404: { description: 'Transaction not found.' } }
      },
      delete: {
        tags: ['Transactions'], summary: 'Delete a transaction', security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Transaction deleted.' }, 404: { description: 'Transaction not found.' } }
      }
    },
    '/categories': {
      get: { tags: ['Categories'], summary: 'List predefined categories', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Category list.' } } }
    },
    '/upload/profile-picture': {
      post: {
        tags: ['Upload'], summary: 'Upload a profile picture', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: ['picture'], properties: { picture: { type: 'string', format: 'binary' } } } } } },
        responses: { 200: { description: 'Profile picture uploaded.' }, 400: { description: 'Invalid or missing image.' }, 503: { description: 'Cloudinary is not configured.' } }
      }
    },
    '/admin/overview': {
      get: { tags: ['Admin'], summary: 'Get admin overview', security: [{ bearerAuth: [] }], responses: { 200: { description: 'User, transaction, and spending category totals.' }, 403: { description: 'Admin role required.' } } }
    }
  }
};

module.exports = swaggerDocument;
