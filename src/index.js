import { Command } from 'commander';
import fs from 'node:fs';
import { createApp } from './app.js';
import { pool } from './db.js';
import { createPhotoStore } from './photos.js';

const program = new Command();
program
  .requiredOption('-a, --address <address>', 'адреса сервера')
  .requiredOption('-p, --port <port>', 'порт сервера')
  .requiredOption('-d, --dir <path>', 'директорія для фото')
  .parse();
const { address, port, dir } = program.opts();

fs.mkdirSync(dir, { recursive: true });

await pool.query('SELECT 1');
console.log('Database connection OK');

const app = createApp({ pool, photos: createPhotoStore(dir) });
app.listen(port, address, () => {
  console.log(`Server: http://${address}:${port}, photos: ${dir}`);
});
