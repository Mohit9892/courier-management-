import 'dotenv/config';
import express from 'express';
import { initDatabase } from '../server/db.ts';
import { createApiRouter } from '../server/routes.ts';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

let dbInitPromise: Promise<{ engine: 'mongodb' | 'local' }> | null = null;

function ensureDbReady(): Promise<{ engine: 'mongodb' | 'local' }> {
  if (!dbInitPromise) {
    dbInitPromise = initDatabase().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

app.use(async (_req, _res, next) => {
  try {
    await ensureDbReady();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api', createApiRouter());

export default app;
