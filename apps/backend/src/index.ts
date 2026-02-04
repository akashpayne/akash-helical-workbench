import { Hono } from 'hono';
import { cors } from 'hono/cors';
import jobs from './routes/jobs';
import models from './routes/models';
import upload from './routes/upload';
import results from './routes/results';
import { db } from './db';

const app = new Hono();

app.use('*', cors());

app.use('*', async (c, next) => {
  const start = Date.now();
  await next();
  console.log(`${c.req.method} ${c.req.path} - ${Date.now() - start}ms`);
});

app.get('/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.route('/api/jobs', jobs);
app.route('/api/models', models);
app.route('/api/upload', upload);
app.route('/api/results', results);

app.onError((err, c) => {
  console.error('Unhandled error:', err.message);
  return c.json({ error: 'Internal server error' }, 500);
});

const port = parseInt(process.env.BACKEND_PORT || '3000', 10);

export default {
  port,
  fetch: app.fetch,
};

process.on('SIGINT', async () => {
  await db.$disconnect();
  process.exit(0);
});
