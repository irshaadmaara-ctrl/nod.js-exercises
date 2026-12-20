# Personal Finance Tracker API

## Setup

1. Run `npm install`.
2. Copy `.env.example` to `.env` and set `MONGO_URI` and a long random `JWT_SECRET`.
3. Set all three Cloudinary variables to enable profile picture uploads.
4. Run `npm start`; API documentation is available at `/docs`.

## Endpoints

- `POST /auth/register`, `POST /auth/login`, `GET /auth/profile`
- `POST /transactions`, `GET /transactions`, `GET /transactions/monthly-summary`
- `PUT /transactions/:id`, `DELETE /transactions/:id`
- `GET /categories`, `POST /upload/profile-picture`
- `GET /admin/overview`

Send protected requests with `Authorization: Bearer <token>`. Income amounts must be positive and expense amounts negative. Registration always creates a `user`; promote trusted administrators directly in MongoDB rather than allowing public registration to grant admin access.

## Deployment

Deploy the folder to Render as a Node web service using `npm install` and `npm start`. Configure the environment variables in the Render dashboard; Render's `RENDER_EXTERNAL_URL` automatically adds the live URL to Swagger servers.
