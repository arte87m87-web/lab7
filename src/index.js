import { Command } from 'commander';
import express from 'express';
import fs from 'node:fs';
import pg from 'pg';

const program = new Command();
program
  .requiredOption('-a, --address <address>', 'адреса сервера')
  .requiredOption('-p, --port <port>', 'порт сервера')
  .requiredOption('-d, --dir <path>', 'директорія для фото')
  .parse();
const { address, port, dir } = program.opts();

fs.mkdirSync(dir, { recursive: true });

const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

const app = express();

app.get('/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

app.listen(port, address, () => {
  console.log(`Server: http://${address}:${port}, photos: ${dir}`);
});
