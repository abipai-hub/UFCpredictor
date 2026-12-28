import { randomBytes } from 'node:crypto'
import { attachDatabasePool } from '@vercel/functions'
import pg from 'pg'

const SCHEMA = `
create table if not exists settings (
  key text primary key,
  value text not null
);
create table if not exists reports (
  id uuid primary key,
  problem text not null,
  district_id text not null,
  lat double precision not null,
  lng double precision not null,
  approximate boolean not null,
  address text not null,
  comment text not null,
  has_photo boolean not null,
  owner text not null,
  created_at timestamptz not null default now()
);
create index if not exists reports_created_at on reports (created_at desc);
create table if not exists votes (
  report_id uuid not null references reports (id) on delete cascade,
  voter text not null,
  who text not null,
  created_at timestamptz not null default now(),
  primary key (report_id, voter)
);
create table if not exists hits (
  kind text not null,
  who text not null,
  at timestamptz not null default now()
);
create index if not exists hits_kind_at on hits (kind, at);
`

/** Номера блокировок: подготовка таблиц и запись отчёта идут строго по одной. */
const LOCK_PREPARE = 7100
export const LOCK_CREATE = 7101

export function connect(url) {
  if (!url) throw new Error('Не задана переменная DATABASE_URL')
  // Сейчас sslmode=require проверяет сертификат базы, но в pg 9 перестанет. Просим проверку явно
  const connectionString = url.replace(/([?&]sslmode=)require\b/, '$1verify-full')
  const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 10_000 })
  // База засыпает без запросов и рвёт простаивающие соединения. Без обработчика это уронит функцию
  pool.on('error', (error) => console.error('pg idle connection', error.message))
  attachDatabasePool(pool)
  return pool
}

export async function transaction(pool, run) {
  const db = await pool.connect()
  let broken
  try {
    await db.query('begin')
    const result = await run(db)
    await db.query('commit')
    return result
  } catch (error) {
    await db.query('rollback').catch((e) => (broken = e))
    throw error
  } finally {
    db.release(broken)
  }
}

/**
 * Возвращает соль для хешей. При первом запуске создаёт таблицы и переносит
 * старый файл с отчётами (`loadOld`), если он есть. Соль переносится вместе
 * с отчётами, поэтому авторы не теряют право удалить свой отчёт.
 */
export async function prepare(pool, loadOld) {
  const readSalt = async (db) => (await db.query("select value from settings where key = 'salt'")).rows[0]?.value
  try {
    const salt = await readSalt(pool)
    if (salt) return salt
  } catch (error) {
    if (error.code !== '42P01') throw error // таблиц ещё нет
  }

  return transaction(pool, async (db) => {
    await db.query('select pg_advisory_xact_lock($1)', [LOCK_PREPARE])
    // Пока ждали очередь, базу мог подготовить другой экземпляр. Повторять SCHEMA тогда нельзя:
    // create index блокирует таблицы, в которые уже идёт запись, и запросы встают намертво
    const { rows } = await db.query("select to_regclass('settings') is not null as created")
    const existing = rows[0].created && (await readSalt(db))
    if (existing) return existing
    await db.query(SCHEMA)

    const old = await loadOld?.()
    for (const r of old?.reports ?? []) {
      await db.query(
        `insert into reports (id, problem, district_id, lat, lng, approximate, address, comment, has_photo, owner, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [r.id, r.problem, r.districtId, r.lat, r.lng, r.approximate, r.address, r.comment, r.photo, r.owner, new Date(r.createdAt)],
      )
      for (const v of r.votes) await db.query('insert into votes (report_id, voter, who) values ($1, $2, $3)', [r.id, v.voter, v.who])
    }
    for (const h of old?.hits ?? []) await db.query('insert into hits (kind, who, at) values ($1, $2, $3)', [h.kind, h.who, new Date(h.t)])

    const salt = old?.salt ?? randomBytes(24).toString('hex')
    await db.query("insert into settings (key, value) values ('salt', $1)", [salt])
    return salt
  })
}
