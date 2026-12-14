import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { openDatabase } from './db.ts';

// Nome próprio, e não PORT, para não disputar a porta do frontend no "npm run dev".
const port = Number(process.env['API_PORT'] ?? 3000);
const dbPath = process.env['DB_PATH'] ?? fileURLToPath(new URL('../data/api-tester.db', import.meta.url));

createApp(openDatabase(dbPath)).listen(port, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`API em http://127.0.0.1:${port}`);
});
