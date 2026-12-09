import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

if (process.env.NODE_ENV === 'production') {
  console.error('[db:seed:demo] Recusado em NODE_ENV=production.');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const { Client } = require(resolve(process.cwd(), 'apps/backend/node_modules/pg'));

function loadBackendEnv() {
  const envPath = resolve(process.cwd(), 'apps/backend/.env');
  if (!existsSync(envPath)) {
    return {};
  }
  const entries = readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#') && line.includes('='))
    .map((line) => {
      const idx = line.indexOf('=');
      return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    });
  return Object.fromEntries(entries);
}

const fileEnv = loadBackendEnv();
const env = { ...fileEnv, ...process.env };

const client = new Client({
  host: env.DB_HOST || '127.0.0.1',
  port: Number(env.DB_PORT || 5432),
  user: env.DB_USER || 'postgres',
  password: env.DB_PASSWORD ?? '',
  database: env.DB_NAME || 'ticket_cultural',
});

client.on('notice', (msg) => {
  if (msg.message) {
    console.log(`[db:seed:demo] ${msg.message}`);
  }
});

try {
  await client.connect();
  const sqlPath = resolve(process.cwd(), 'scripts/dados-ficticios.sql');
  const sql = readFileSync(sqlPath, 'utf8');
  await client.query(sql);
} catch (error) {
  console.error(
    '[db:seed:demo] Erro ao executar carga fictícia:',
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
