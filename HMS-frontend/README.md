# Hospital Management System

The frontend uses the HMS backend API, which reads and writes application data in PostgreSQL.

## Run locally

1. Start PostgreSQL and create the database configured by `HMS-backend/.env`.
2. In `HMS-backend`, copy `.env.example` to `.env`, then set the PostgreSQL credentials and a private JWT secret.
3. Install backend dependencies and apply the schema:

   ```sh
   npm install
   npm run db:migrate
   npm run db:seed-admin
   npm run dev
   ```

   The API listens on port `5000` with the example configuration. Check `http://localhost:5000/api/health`; a healthy response includes `"database":"connected"`.

4. In `HMS-frontend`, copy `.env.example` to `.env`, install dependencies, and start Vite:

   ```sh
   npm install
   npm run dev
   ```

   `VITE_API_URL` must point to the backend `/api/v1` URL. Keep `VITE_DEMO_MODE=false` to use live API data. Demo fixtures are only used when explicitly enabling demo mode during local development.

Do not commit either `.env` file. Use the example files only as templates and replace all placeholder credentials before running the application.
