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

const shouldReset = process.argv.includes('--reset');

const RESET_DEMO_SQL = `
DO $$
DECLARE
  marcador constant text := '[CARGA FICTICIA TICKET CULTURAL V1]';
  demo_evento_ids uuid[];
  demo_evento_texts text[];
  demo_espectador_ids integer[];
  demo_usuario_ids integer[];
  demo_func_ids integer[];
  demo_pessoa_ids integer[];
  demo_ingresso_ids integer[];
  demo_dep_ids integer[];
  qtd_eventos integer := 0;
  qtd_ingressos integer := 0;
  qtd_espectadores integer := 0;
  qtd_usuarios integer := 0;
BEGIN
  SELECT coalesce(array_agg(id), ARRAY[]::uuid[]) INTO demo_evento_ids
  FROM eventos
  WHERE descricao LIKE marcador || '%';

  SELECT coalesce(array_agg(id::text), ARRAY[]::text[]) INTO demo_evento_texts
  FROM unnest(demo_evento_ids) AS id;

  SELECT coalesce(array_agg(id_espectador), ARRAY[]::integer[]) INTO demo_espectador_ids
  FROM espectador
  WHERE email LIKE '%.carga-teste@example.test';

  SELECT coalesce(array_agg(id_usuario), ARRAY[]::integer[]) INTO demo_usuario_ids
  FROM "Usuario"
  WHERE email LIKE '%.carga-teste@example.test';

  SELECT coalesce(array_agg(id_funcionario), ARRAY[]::integer[]) INTO demo_func_ids
  FROM "Usuario"
  WHERE id_usuario = ANY(demo_usuario_ids);

  SELECT coalesce(array_agg(DISTINCT id_pessoa), ARRAY[]::integer[]) INTO demo_pessoa_ids
  FROM (
    SELECT id_pessoa FROM espectador WHERE id_espectador = ANY(demo_espectador_ids)
    UNION ALL
    SELECT id_pessoa FROM "Funcionario" WHERE id_funcionario = ANY(demo_func_ids)
  ) pessoas;

  SELECT coalesce(array_agg(id_dependente), ARRAY[]::integer[]) INTO demo_dep_ids
  FROM dependente
  WHERE id_espectador = ANY(demo_espectador_ids);

  SELECT coalesce(array_agg(id), ARRAY[]::integer[]) INTO demo_ingresso_ids
  FROM ingressos
  WHERE evento_id = ANY(demo_evento_texts)
     OR espectador_id = ANY(demo_espectador_ids);

  DELETE FROM ingressos_assentos
  WHERE ingresso_id = ANY(demo_ingresso_ids)
     OR evento_id = ANY(demo_evento_texts);

  DELETE FROM ingressos_dependentes
  WHERE ingresso_id = ANY(demo_ingresso_ids);

  DELETE FROM ingressos
  WHERE id = ANY(demo_ingresso_ids);
  GET DIAGNOSTICS qtd_ingressos = ROW_COUNT;

  DELETE FROM bloqueios_assento
  WHERE "eventoId" = ANY(demo_evento_ids);

  DELETE FROM eventos
  WHERE id = ANY(demo_evento_ids);
  GET DIAGNOSTICS qtd_eventos = ROW_COUNT;

  IF to_regclass('public.dependente_de_espectador') IS NOT NULL THEN
    EXECUTE 'DELETE FROM dependente_de_espectador WHERE id_espectador = ANY($1) OR id_dependente = ANY($2)'
      USING demo_espectador_ids, demo_dep_ids;
  END IF;

  IF to_regclass('public.dependente_ingresso') IS NOT NULL THEN
    EXECUTE 'DELETE FROM dependente_ingresso WHERE id_dependente = ANY($1)'
      USING demo_dep_ids;
  END IF;

  IF to_regclass('public.cancelamento_ingresso') IS NOT NULL THEN
    IF to_regclass('public.ingresso') IS NOT NULL THEN
      EXECUTE 'DELETE FROM cancelamento_ingresso WHERE id_usuario = ANY($1) OR id_ingresso IN (SELECT id_ingresso FROM ingresso WHERE id_espectador = ANY($2) OR id_usuario = ANY($1))'
        USING demo_usuario_ids, demo_espectador_ids;
    ELSE
      EXECUTE 'DELETE FROM cancelamento_ingresso WHERE id_usuario = ANY($1)'
        USING demo_usuario_ids;
    END IF;
  END IF;

  IF to_regclass('public.ingresso') IS NOT NULL THEN
    EXECUTE 'DELETE FROM ingresso WHERE id_espectador = ANY($1) OR id_usuario = ANY($2)'
      USING demo_espectador_ids, demo_usuario_ids;
  END IF;

  IF to_regclass('public.cancelamento_evento') IS NOT NULL THEN
    EXECUTE 'DELETE FROM cancelamento_evento WHERE id_usuario = ANY($1)'
      USING demo_usuario_ids;
  END IF;

  IF to_regclass('public.token') IS NOT NULL THEN
    EXECUTE 'DELETE FROM token WHERE id_usuario = ANY($1)'
      USING demo_usuario_ids;
  END IF;

  DELETE FROM dependente
  WHERE id_dependente = ANY(demo_dep_ids);

  DELETE FROM espectador
  WHERE id_espectador = ANY(demo_espectador_ids);
  GET DIAGNOSTICS qtd_espectadores = ROW_COUNT;

  DELETE FROM "Usuario"
  WHERE id_usuario = ANY(demo_usuario_ids);
  GET DIAGNOSTICS qtd_usuarios = ROW_COUNT;

  DELETE FROM "Funcionario"
  WHERE id_funcionario = ANY(demo_func_ids);

  DELETE FROM "Pessoa"
  WHERE id_pessoa = ANY(demo_pessoa_ids);

  RAISE NOTICE 'Limpeza prévia concluída: % evento(s), % ingresso(s), % espectador(es) e % usuário(s) fictício(s) removido(s).',
    qtd_eventos, qtd_ingressos, qtd_espectadores, qtd_usuarios;
END $$;
`;

try {
  await client.connect();
  const localTimeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  await client.query(`SELECT set_config('TimeZone', $1, false)`, [localTimeZone]);
  if (shouldReset) {
    await client.query(RESET_DEMO_SQL);
  }
  const sqlPath = resolve(process.cwd(), 'scripts/dados-ficticios.sql');
  const sql = readFileSync(sqlPath, 'utf8');
  await client.query(sql);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error('[db:seed:demo] Erro ao executar carga fictícia:', message);
  if (!shouldReset && message.includes('A carga fictícia já existe')) {
    console.error(
      '[db:seed:demo] Dica: para substituir os dados fictícios anteriores sem apagar usuários/eventos reais, execute: pnpm db:seed:demo:reset',
    );
  }
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
