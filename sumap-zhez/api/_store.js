import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { LOCK_CREATE, prepare, transaction } from './_db.js'

/**
 * Правила общей базы: проверка данных, лимиты и права.
 * Отчёты и голоса лежат в Postgres, фото в отдельном хранилище.
 *
 * photos: { put(id, bytes), remove(id) }
 */
const PROBLEMS = ['rust', 'smell', 'turbid', 'pressure', 'outage', 'accident', 'ok']
const LIMITS = { reportsPerHour: 10, reportsPerDay: 25, votesPerHour: 60, allReportsPerDay: 300, votesPerIp: 5 }
const PHOTO_MAX = 700_000

export class ApiError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
  }
}

const bad = () => new ApiError(400, 'bad')
const gone = () => new ApiError(404, 'gone')
const text = (v, max) => {
  if (v === undefined || v === null) return ''
  if (typeof v !== 'string') throw bad()
  return v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max)
}
const deviceOf = (v) => {
  if (typeof v !== 'string' || !/^[a-f0-9]{32}$/.test(v)) throw bad()
  return v
}

const idOf = (v) => {
  if (typeof v !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v)) throw gone()
  return v
}

function parsePhoto(v) {
  if (!v) return undefined
  if (typeof v !== 'string' || v.length > PHOTO_MAX * 1.4) throw bad()
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(v)
  if (!match) throw bad()
  const bytes = Buffer.from(match[1], 'base64')
  if (bytes.length > PHOTO_MAX || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw bad()
  return bytes
}

function parseReport(body) {
  if (!body || typeof body !== 'object') throw bad()
  const { problem, districtId, lat, lng } = body
  if (!PROBLEMS.includes(problem)) throw bad()
  if (typeof districtId !== 'string' || !/^[a-z0-9]{1,20}$/.test(districtId)) throw bad()
  // Жезказган, Сатпаев, Жезды и окрестности
  if (typeof lat !== 'number' || typeof lng !== 'number') throw bad()
  if (!(lat > 47.3 && lat < 48.4 && lng > 66.6 && lng < 68.4)) throw bad()
  return {
    problem,
    districtId,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    approximate: body.approximate === true,
    address: text(body.address, 80),
    comment: text(body.comment, 300),
  }
}

const hash = (salt, kind, value) => createHmac('sha256', salt).update(`${kind}:${value}`).digest('base64url').slice(0, 22)

async function checkReportLimit(db, who) {
  const { rows } = await db.query(
    `select count(*)::int as everyone,
            (count(*) filter (where who = $1))::int as day,
            (count(*) filter (where who = $1 and at > now() - interval '1 hour'))::int as hour
     from hits where kind = 'report' and at > now() - interval '1 day'`,
    [who],
  )
  const { everyone, day, hour } = rows[0]
  if (hour >= LIMITS.reportsPerHour || day >= LIMITS.reportsPerDay || everyone >= LIMITS.allReportsPerDay) throw new ApiError(429, 'rate')
}

export function createStore({ pool, photos, adminKey, loadOld }) {
  // Если база не ответила при запуске, следующий запрос попробует ещё раз
  let preparing
  const ready = () =>
    (preparing ??= prepare(pool, loadOld).catch((error) => {
      preparing = undefined
      throw error
    }))

  const isAdmin = (key) => {
    if (!adminKey || typeof key !== 'string') return false
    const a = createHmac('sha256', 'admin').update(key).digest()
    const b = createHmac('sha256', 'admin').update(adminKey).digest()
    return timingSafeEqual(a, b)
  }

  /** Наружу не уходят ни хеши устройств, ни хеши адресов. */
  async function list() {
    await ready()
    const { rows } = await pool.query(
      `select r.*, count(v.voter)::int as confirmations
       from reports r left join votes v on v.report_id = r.id
       where r.created_at > now() - interval '90 days'
       group by r.id order by r.created_at desc limit 3000`,
    )
    return rows.map((r) => ({
      id: r.id,
      problem: r.problem,
      districtId: r.district_id,
      lat: r.lat,
      lng: r.lng,
      approximate: r.approximate,
      address: r.address,
      comment: r.comment,
      createdAt: r.created_at.getTime(),
      confirmations: r.confirmations,
      ...(r.has_photo ? { photo: `/api/photo?id=${r.id}` } : {}),
    }))
  }

  return {
    list,

    async create(body, ip) {
      const fields = parseReport(body)
      const device = deviceOf(body.device)
      const bytes = parsePhoto(body.photo)
      const salt = await ready()
      const who = hash(salt, 'ip', ip)
      const id = randomUUID()

      if (bytes) {
        // Лимит проверяем до загрузки фото, чтобы спам не занимал место
        await checkReportLimit(pool, who)
        await photos.put(id, bytes)
      }
      try {
        await transaction(pool, async (db) => {
          // Без очереди два одновременных запроса обошли бы лимит
          await db.query('select pg_advisory_xact_lock($1)', [LOCK_CREATE])
          await checkReportLimit(db, who)
          await db.query("delete from hits where at < now() - interval '1 day'")
          await db.query("insert into hits (kind, who) values ('report', $1)", [who])
          await db.query(
            `insert into reports (id, problem, district_id, lat, lng, approximate, address, comment, has_photo, owner)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [id, fields.problem, fields.districtId, fields.lat, fields.lng, fields.approximate, fields.address, fields.comment, Boolean(bytes), hash(salt, 'device', device)],
          )
        })
      } catch (error) {
        if (bytes) await photos.remove(id).catch((e) => console.error('photo cleanup', e))
        throw error
      }
      return { id, reports: await list() }
    },

    async confirm(body, ip) {
      const device = deviceOf(body?.device)
      const id = idOf(body.id)
      const salt = await ready()
      const voter = hash(salt, 'device', device)
      const who = hash(salt, 'ip', ip)
      await transaction(pool, async (db) => {
        // Голоса с одного адреса считаем по очереди, чтобы лимит нельзя было обойти
        await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [who])
        const report = (await db.query('select owner from reports where id = $1 for share', [id])).rows[0]
        if (!report) throw gone()
        if (report.owner === voter) throw bad()
        if (body.on !== true) {
          await db.query('delete from votes where report_id = $1 and voter = $2', [id, voter])
          return
        }
        const { rows } = await db.query(
          `select exists (select 1 from votes where report_id = $1 and voter = $2) as already,
                  (select count(*) from votes where report_id = $1 and who = $3)::int as same_ip,
                  (select count(*) from hits where kind = 'vote' and who = $3 and at > now() - interval '1 hour')::int as hour`,
          [id, voter, who],
        )
        if (rows[0].already) return
        if (rows[0].hour >= LIMITS.votesPerHour || rows[0].same_ip >= LIMITS.votesPerIp) throw new ApiError(429, 'rate')
        await db.query("insert into hits (kind, who) values ('vote', $1)", [who])
        await db.query('insert into votes (report_id, voter, who) values ($1, $2, $3) on conflict do nothing', [id, voter, who])
      })
      return { reports: await list() }
    },

    async remove(body, key) {
      const admin = isAdmin(key)
      const device = admin ? undefined : deviceOf(body?.device)
      const id = idOf(body?.id)
      const salt = await ready()
      const report = (await pool.query('select owner, has_photo from reports where id = $1', [id])).rows[0]
      if (!report) throw gone()
      if (!admin && report.owner !== hash(salt, 'device', device)) throw new ApiError(403, 'forbidden')
      await pool.query('delete from reports where id = $1', [id])
      if (report.has_photo) await photos.remove(id).catch((e) => console.error('photo delete', e))
      return { reports: await list() }
    },
  }
}
