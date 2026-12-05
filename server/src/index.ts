import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { initDatabase } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config();

const PORT = Number(process.env.PORT || 4000);

initDatabase();
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CampusCare server running on port ${PORT}`);
});
