# Astral Game Shop

The `frontend` is a Next.js app. The `backend` is an Express API that uses Prisma, PostgreSQL, and Google OAuth.

## Local development

1. Copy `backend/.env.example` to `backend/.env` and set the PostgreSQL connection URL, a JWT secret, and your Google OAuth credentials. Register the callback URL from `GOOGLE_REDIRECT_URI` in your Google OAuth client settings.
2. Copy `frontend/.env.example` to `frontend/.env.local`.
3. Run the following in `backend`.

   ```sh
   npm ci
   npx prisma generate
   npx prisma migrate dev
   npm run dev
   ```

4. In a second terminal, run the following in `frontend`.

   ```sh
   npm ci
   npm run dev
   ```

Open `http://localhost:3000`. The API defaults to `http://localhost:4000`.
