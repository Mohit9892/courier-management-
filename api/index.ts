import 'dotenv/config';
import express from 'express';
import { initDatabase } from '../server/db.ts';
import { createApiRouter } from '../server/routes.ts';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Normalize Vercel rewrite (/api/index?__route=...) back to /api/<path>
app.use((req, _res, next) => {
  const url = new URL(req.url, 'http://localhost');
  const rewrittenRoute = url.searchParams.get('__route');
  if (rewrittenRoute !== null) {
    url.searchParams.delete('__route');
    const cleanRoute = rewrittenRoute.replace(/^\/+/, '');
    const qs = url.searchParams.toString();
    req.url = `/api/${cleanRoute}${qs ? `?${qs}` : ''}`;
  }
  next();
});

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
