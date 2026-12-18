// lib/db.js · DB 연결 (운영: Neon Postgres / 로컬: PGlite 내장 Postgres)
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS inquiries (
     id SERIAL PRIMARY KEY,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     company TEXT NOT NULL,
     name TEXT NOT NULL,
     email TEXT NOT NULL,
     phone TEXT NOT NULL DEFAULT '',
     topic TEXT NOT NULL DEFAULT '',
     message TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'new',
     memo TEXT NOT NULL DEFAULT '',
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS inquiries_created ON inquiries (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS site_content (
     key TEXT PRIMARY KEY,
     value JSONB NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`
];

let runner = null;

async function init() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(url);
    const run = (text, params = []) => sql.query(text, params);
    for (const st of SCHEMA) await run(st);
    return run;
  }
  if (process.env.VERCEL) throw new Error('DB_NOT_CONFIGURED');
  const mod = '@electric-sql/pglite'; // 변수로 불러와 배포 번들에 포함되지 않게 함
  const { PGlite } = await import(mod);
  const db = new PGlite(process.env.PGLITE_DIR || undefined);
  for (const st of SCHEMA) await db.exec(st);
  return async (text, params = []) => (await db.query(text, params)).rows;
}

export async function q(text, params = []) {
  if (!runner) runner = init().catch(e => { runner = null; throw e; });
  const run = await runner;
  return run(text, params);
}
