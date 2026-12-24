import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'

/**
 * Вся база: один JSON-документ. Запись условная (по ETag): если документ
 * успели изменить, читаем его заново и повторяем. Бэкенд передаётся снаружи,
 * поэтому перейти на Postgres можно, не трогая правила ниже.
 *
 * backend: { read(): {doc, etag} | null, write(doc, etag?): boolean, putPhoto(id, bytes), delPhoto(id) }
 */
const PROBLEMS = ['rust', 'smell', 'turbid', 'pressure', 'outage', 'accident', 'ok']
const HOUR = 3_600_000
const DAY = 24 * HOUR
const LIMITS = { reportsPerHour: 10, reportsPerDay: 25, votesPerHour: 60, allReportsPerDay: 300, votesPerIp: 5, stored: 3000 }
const PHOTO_MAX = 700_000

export class ApiError extends Error {
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
  }
}

const bad = () => new ApiError(400, 'bad')
const text = (v, max) => {
  if (v === undefined || v === null) return ''
  if (typeof v !== 'string') throw bad()
  return v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max)
}
const deviceOf = (v) => {
  if (typeof v !== 'string' || !/^[a-f0-9]{32}$/.test(v)) throw bad()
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

const emptyDoc = () => ({ version: 1, salt: randomBytes(24).toString('hex'), reports: [], hits: [] })
const hash = (doc, kind, value) => createHmac('sha256', doc.salt).update(`${kind}:${value}`).digest('base64url').slice(0, 22)

/** Наружу не уходят ни хеши устройств, ни хеши адресов. */
const publicList = (doc) =>
  doc.reports
    .filter((r) => r.createdAt > Date.now() - 90 * DAY)
    .map(({ owner: _owner, votes, photo, ...r }) => ({
      ...r,
      confirmations: votes.length,
      ...(photo ? { photo: `/api/photo?id=${r.id}` } : {}),
    }))

export function createStore(backend, { adminKey } = {}) {
  const isAdmin = (key) => {
    if (!adminKey || typeof key !== 'string') return false
    const a = createHmac('sha256', 'admin').update(key).digest()
    const b = createHmac('sha256', 'admin').update(adminKey).digest()
    return timingSafeEqual(a, b)
  }

  async function update(change) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const current = await backend.read()
      const doc = current?.doc ?? emptyDoc()
      doc.hits = doc.hits.filter((h) => h.t > Date.now() - DAY)
      const result = change(doc)
      if (await backend.write(doc, current?.etag)) return { doc, result }
      await new Promise((r) => setTimeout(r, 40 + Math.random() * 120 * (attempt + 1)))
    }
    throw new ApiError(503, 'busy')
  }

  return {
    async list() {
      const current = await backend.read()
      return current ? publicList(current.doc) : []
    },

    async create(body, ip) {
      const fields = parseReport(body)
      const device = deviceOf(body.device)
      const bytes = parsePhoto(body.photo)
      const id = randomUUID()

      // Лимит проверяем до загрузки фото, чтобы спам не занимал место
      const check = (doc) => {
        const who = hash(doc, 'ip', ip)
        const mine = doc.hits.filter((h) => h.kind === 'report' && h.who === who)
        if (
          mine.length >= LIMITS.reportsPerDay ||
          mine.filter((h) => h.t > Date.now() - HOUR).length >= LIMITS.reportsPerHour ||
          doc.hits.filter((h) => h.kind === 'report').length >= LIMITS.allReportsPerDay
        )
          throw new ApiError(429, 'rate')
        return who
      }
      if (bytes) {
        const current = await backend.read()
        if (current) check(current.doc)
        await backend.putPhoto(id, bytes)
      }
      try {
        const { doc } = await update((d) => {
          const who = check(d)
          d.hits.push({ kind: 'report', who, t: Date.now() })
          d.reports.unshift({ id, ...fields, createdAt: Date.now(), photo: Boolean(bytes), owner: hash(d, 'device', device), votes: [] })
          d.reports.length = Math.min(d.reports.length, LIMITS.stored)
        })
        return { id, reports: publicList(doc) }
      } catch (error) {
        if (bytes) await backend.delPhoto(id).catch(() => {})
        throw error
      }
    },

    async confirm(body, ip) {
      const device = deviceOf(body?.device)
      const { doc } = await update((d) => {
        const report = d.reports.find((r) => r.id === body.id)
        if (!report) throw new ApiError(404, 'gone')
        const voter = hash(d, 'device', device)
        if (report.owner === voter) throw bad()
        const who = hash(d, 'ip', ip)
        const has = report.votes.some((v) => v.voter === voter)
        if (body.on === true && !has) {
          const recent = d.hits.filter((h) => h.kind === 'vote' && h.who === who && h.t > Date.now() - HOUR)
          if (recent.length >= LIMITS.votesPerHour || report.votes.filter((v) => v.who === who).length >= LIMITS.votesPerIp)
            throw new ApiError(429, 'rate')
          d.hits.push({ kind: 'vote', who, t: Date.now() })
          report.votes.push({ voter, who })
        } else if (body.on !== true && has) {
          report.votes = report.votes.filter((v) => v.voter !== voter)
        }
      })
      return { reports: publicList(doc) }
    },

    async remove(body, key) {
      const admin = isAdmin(key)
      const device = admin ? undefined : deviceOf(body?.device)
      const { doc, result } = await update((d) => {
        const report = d.reports.find((r) => r.id === body.id)
        if (!report) throw new ApiError(404, 'gone')
        if (!admin && report.owner !== hash(d, 'device', device)) throw new ApiError(403, 'forbidden')
        d.reports = d.reports.filter((r) => r !== report)
        return report
      })
      if (result.photo) await backend.delPhoto(result.id).catch((e) => console.error('photo delete', e))
      return { reports: publicList(doc) }
    },
  }
}
