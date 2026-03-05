import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb, closeDb } from './db/index.js';
import authRoutes from './routes/auth.js';
import itemsRoutes from './routes/items.js';
import syncRoutes from './routes/sync.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, '..', 'uploads');

const app = Fastify({ logger: true });

// Inicializar banco (roda migrations)
const db = getDb();
app.decorate('db', db);
app.addHook('onClose', () => closeDb());

await app.register(cors, {
  origin: process.env.CORS_ORIGIN || true,
});

// Servir uploads
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
await app.register(fastifyStatic, {
  root: UPLOADS_DIR,
  prefix: '/uploads/',
  decorateReply: false,
});

// Rotas
await app.register(authRoutes);
await app.register(itemsRoutes);
await app.register(syncRoutes);

// Health check
app.get('/api/health', async () => {
  const itemCount = db.prepare('SELECT COUNT(*) as n FROM items').get().n;
  const edgeCount = db.prepare('SELECT COUNT(*) as n FROM edges').get().n;
  return { ok: true, items: itemCount, edges: edgeCount, timestamp: new Date().toISOString() };
});

// Start
const start = async () => {
  try {
    const host = process.env.HOST || '0.0.0.0';
    const port = parseInt(process.env.PORT || '3000', 10);
    await app.listen({ host, port });
    app.log.info(`Server listening on http://${host}:${port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
