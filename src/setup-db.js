import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

const pool = new Pool({
  host: config.database.host,
  port: config.database.port,
  database: config.database.database,
  user: config.database.user,
  password: config.database.password,
});

async function setupDatabase() {
  try {
    console.log('Setting up database...');
    console.log(`Connecting to ${config.database.host}:${config.database.port}/${config.database.database}`);

    const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    await pool.query(schema);
    console.log('Database schema created successfully!');

    await pool.end();
    console.log('Setup complete.');
    process.exit(0);
  } catch (error) {
    console.error('Error setting up database:', error.message);
    await pool.end();
    process.exit(1);
  }
}

setupDatabase();
