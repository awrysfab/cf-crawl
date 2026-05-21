import dotenv from 'dotenv';

dotenv.config();

export const config = {
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'comifuro',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },
  api: {
    baseUrl: process.env.API_BASE_URL || '',
    apiKey: process.env.API_KEY || '',
    delayMs: parseInt(process.env.API_DELAY_MS) || 200,
  },
  server: {
    port: parseInt(process.env.PORT) || 3001,
  },
};
