import { Pool, PoolConfig } from "pg";
import dotenv from "dotenv";

dotenv.config();

const getPoolConfig = (): PoolConfig => {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.NODE_ENV === "production"
          ? { rejectUnauthorized: true }
          : undefined,
    };
  }

  if (
    process.env.DB_HOST &&
    process.env.DB_USER &&
    process.env.DB_NAME
  ) {
    return {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    };
  }

  throw new Error(
    "Configure DATABASE_URL or DB_HOST, DB_USER, and DB_NAME in .env"
  );
};

export const pool = new Pool(getPoolConfig());

pool.on("connect", () => {
  console.log("PostgreSQL connected successfully!");
});

pool.on("error", (error) => {
  console.error("PostgreSQL connection error:", error);
});

export default pool;
