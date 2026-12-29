import "server-only";

type Row = Record<string, unknown>;
interface Db {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}

/** Thrown when a deployed site has no database address. */
export class NoDatabase extends Error {}

const SCHEMA = `
create table if not exists users (
  id text primary key, email text not null unique, name text not null,
  role text not null check (role in ('candidate', 'teacher')),
  password_hash text not null, created_at timestamptz not null default now());
create table if not exists sessions (
  id text primary key, user_id text not null references users on delete cascade, expires_at timestamptz not null);
create index if not exists sessions_user on sessions (user_id);
create table if not exists throttle (key text primary key, hits int not null, resets_at timestamptz not null);
create table if not exists mocks (
  id text primary key, teacher_id text not null references users on delete cascade, code text not null unique,
  title text not null, listed boolean not null default false, published boolean not null default false,
  opens_at timestamptz, closes_at timestamptz, draft jsonb not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists mocks_teacher on mocks (teacher_id);
create table if not exists attempts (
  id text primary key, user_id text not null references users on delete cascade,
  mock_id text references mocks on delete set null, exam_id text, section_id text, title text not null,
  started_at timestamptz not null default now(), submitted_at timestamptz, late boolean not null default false,
  score double precision, out_of double precision, qualified boolean not null default false,
  sections jsonb, cutoff jsonb, answers jsonb, times jsonb, writing jsonb, writing_feedback jsonb, report jsonb,
  review text, ai_calls int not null default 0);
create index if not exists attempts_user on attempts (user_id, submitted_at desc);
create index if not exists attempts_mock on attempts (mock_id);
create unique index if not exists attempts_open on attempts (user_id, mock_id) where submitted_at is null;
`;

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL || process.env.NETLIFY_DB_URL || process.env.NETLIFY_DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
    pool.on("error", (e) => console.error("Idle database connection failed", e.message));
    // The lock stops two new server instances from creating tables at the same moment.
    await pool.query(`begin; select pg_advisory_xact_lock(727001); ${SCHEMA} commit;`);
    return { query: async <T,>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as T[] };
  }
  if (process.env.NODE_ENV === "production" && !process.env.MOCKZEN_LOCAL_DB) throw new NoDatabase("DATABASE_URL is not set.");
  // On a developer's machine: Postgres running inside Node, stored in a folder. Never bundled for production.
  const { PGlite } = (await import(/* turbopackIgnore: true */ /* webpackIgnore: true */ String("@electric-sql/pglite"))) as typeof import("@electric-sql/pglite");
  const lite = await PGlite.create(process.env.MOCKZEN_LOCAL_DB || ".data");
  await lite.exec(SCHEMA);
  return { query: async <T,>(sql: string, params?: unknown[]) => (await lite.query(sql, params as unknown[])).rows as T[] };
}

// Kept on globalThis so that hot reloads in development reuse the connection.
const shared = globalThis as { mockzenDb?: Promise<Db> };

export async function query<T = Row>(sql: string, params?: unknown[]): Promise<T[]> {
  shared.mockzenDb ??= connect().catch((e) => {
    shared.mockzenDb = undefined; // Try again on the next request.
    throw e;
  });
  return (await shared.mockzenDb).query<T>(sql, params);
}
