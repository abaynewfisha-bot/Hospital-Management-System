import dotenv from "dotenv";
import { Pool, PoolConfig } from "pg";

dotenv.config();

const getPoolConfig = (): PoolConfig => {
  const {
    DATABASE_URL,
    DB_HOST,
    DB_PORT,
    DB_NAME,
    DB_USER,
    DB_PASSWORD,
  } = process.env;

  if (DATABASE_URL) {
    return {
      connectionString: DATABASE_URL,
    };
  }

  if (!DB_HOST || !DB_USER || !DB_NAME) {
    throw new Error(
      "Configure DATABASE_URL or DB_HOST, DB_USER, and DB_NAME in .env"
    );
  }

  return {
    host: DB_HOST,
    port: Number(DB_PORT || 5432),
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASSWORD,
  };
};

export const pool = new Pool(getPoolConfig());

export default pool;
