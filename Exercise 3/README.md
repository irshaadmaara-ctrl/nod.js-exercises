# Exercise 3: JWT Authentication

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `MONGO_URI` to a running MongoDB instance and replace `JWT_SECRET` with a long random value.
4. Run `npm start` to start the API at `http://localhost:5000`.

Run the automated tests with `npm test`. They use a temporary in-memory user store and do not require MongoDB.

## Routes

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/auth/profile` | Bearer token |
| GET | `/admin/dashboard` | Bearer token with `admin` role |

Import `postman/collections/Exercise 3 Auth API.postman_collection.json` into Postman. Run all eight requests in order; the collection generates unique test emails and saves the tokens from successful logins automatically.

For this exercise, registration accepts `role: "admin"` to make both roles testable. A production system should only grant admin privileges through a trusted administrative workflow.
