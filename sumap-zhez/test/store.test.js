import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import pg from 'pg'
import { createStore } from '../api/_store.js'

const url = process.env.TEST_DATABASE_URL
if (!url) throw new Error('Нужен Postgres: TEST_DATABASE_URL=postgres://... npm test')

/** Каждый тест работает в своей схеме и убирает её за собой, остальные таблицы не трогает. */
async function setup(t, options = {}) {
  const schema = `test_${randomBytes(6).toString('hex')}`
  const admin = new pg.Client(url)
  await admin.connect()
  await admin.query(`create schema ${schema}`)
  const pools = []
  const saved = new Map()
  const photos = { put: async (id, bytes) => void saved.set(id, bytes), remove: async (id) => void saved.delete(id) }
  const open = (extra) => {
    const pool = new pg.Pool({ connectionString: url, max: 5, options: `-c search_path=${schema}` })
    pools.push(pool)
    return createStore({ pool, photos, ...options, ...extra })
  }
  t.after(async () => {
    await Promise.all(pools.map((p) => p.end()))
    await admin.query(`drop schema ${schema} cascade`)
    await admin.end()
  })
  const store = open()
  return { store, open, saved, sql: (text, params) => pools[0].query(text, params) }
}

const device = (n) => String(n).padStart(32, '0')
const report = (n, extra) => ({ device: device(n), problem: 'rust', districtId: 'm6', lat: 47.8, lng: 67.7, comment: `№${n}`, ...extra })
const code = (value) => (error) => error.code === value
const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]).toString('base64')
const settled = async (jobs) => (await Promise.allSettled(jobs)).reduce((n, r) => n + (r.status === 'fulfilled' ? 1 : 0), 0)

test('одновременные отчёты не теряются, даже когда база только создаётся', async (t) => {
  const { store, open } = await setup(t)
  const stores = [store, open(), open()]
  await Promise.all(Array.from({ length: 9 }, (_, i) => stores[i % 3].create(report(i), `ip${i}`)))
  assert.equal((await store.list()).length, 9)
})

test('голос считается один раз, автор за себя не голосует', async (t) => {
  const { store } = await setup(t)
  const { id } = await store.create(report(1), 'a')
  await Promise.all([1, 2, 3].map(() => store.confirm({ id, on: true, device: device(2) }, 'b')))
  let { reports } = await store.confirm({ id, on: true, device: device(2) }, 'c')
  assert.equal(reports[0].confirmations, 1)
  await assert.rejects(store.confirm({ id, on: true, device: device(1) }, 'a'), code('bad'))
  ;({ reports } = await store.confirm({ id, on: false, device: device(2) }, 'b'))
  assert.equal(reports[0].confirmations, 0)
})

test('лимиты нельзя обойти одновременными запросами', async (t) => {
  const { store } = await setup(t)
  assert.equal(await settled(Array.from({ length: 16 }, (_, i) => store.create(report(i), 'spam'))), 10)
  await assert.rejects(store.create(report(99, { photo: jpeg }), 'spam'), code('rate'))
  const { id } = await store.create(report(50), 'other')
  assert.equal(await settled(Array.from({ length: 9 }, (_, i) => store.confirm({ id, on: true, device: device(100 + i) }, 'one-ip'))), 5)
})

test('удаляет автор или владелец, вместе с фото и голосами', async (t) => {
  const { store, open, saved, sql } = await setup(t, { adminKey: 'secret' })
  const a = await store.create(report(1, { photo: jpeg }), 'a')
  assert.equal(a.reports[0].photo, `/api/photo?id=${a.id}`)
  await store.confirm({ id: a.id, on: true, device: device(5) }, 'b')
  assert.equal(saved.size, 1)
  await assert.rejects(store.remove({ id: a.id, device: device(2) }), code('forbidden'))
  await assert.rejects(store.remove({ id: a.id, device: device(2) }, 'wrong'), code('forbidden'))
  await store.remove({ id: a.id, device: device(1) })
  assert.equal(saved.size, 0)
  assert.equal((await sql('select 1 from votes')).rowCount, 0)
  const b = await store.create(report(1), 'a')
  assert.equal((await store.remove({ id: b.id }, 'secret')).reports.length, 0)
  await assert.rejects(store.remove({ id: b.id }, 'secret'), code('gone'))
  // Без ключа в настройках прав владельца нет ни у кого
  const open2 = open({ adminKey: undefined })
  const c = await open2.create(report(1), 'a')
  await assert.rejects(open2.remove({ id: c.id, device: device(3) }, ''), code('forbidden'))
})

test('плохие данные не проходят', async (t) => {
  const { store } = await setup(t)
  const wrong = [
    { problem: 'x' }, { lat: 10 }, { lat: '47.8' }, { districtId: '<b>' }, { device: 'abc' }, { comment: {} },
    { photo: 'data:image/svg+xml;base64,AAAA' }, { photo: 'data:image/jpeg;base64,AAAA' },
  ]
  for (const extra of wrong) await assert.rejects(store.create(report(1, extra), 'a'), code('bad'))
  await assert.rejects(store.create(null, 'a'), code('bad'))
  for (const id of [undefined, 'x', "' or 1=1 --", randomUUID()]) {
    await assert.rejects(store.confirm({ id, on: true, device: device(1) }, 'a'), code('gone'))
    await assert.rejects(store.remove({ id, device: device(1) }), code('gone'))
  }
  const { reports } = await store.create(report(1, { comment: `'); drop table reports; --\u0000 ${'x'.repeat(999)}` }), 'b')
  assert.equal(reports[0].comment.length, 300)
  assert.ok(reports[0].comment.startsWith("'); drop table reports; --"))
})

test('служебные данные не уходят наружу и не хранятся открыто', async (t) => {
  const { store, sql } = await setup(t)
  await store.create(report(7), '10.1.2.3')
  assert.deepEqual(Object.keys((await store.list())[0]).sort(), ['address', 'approximate', 'comment', 'confirmations', 'createdAt', 'districtId', 'id', 'lat', 'lng', 'problem'])
  const raw = JSON.stringify([(await sql('select * from reports')).rows, (await sql('select * from hits')).rows])
  assert.ok(!raw.includes('10.1.2.3') && !raw.includes(device(7)))
})

test('старый файл переносится один раз, автор сохраняет свои права', async (t) => {
  const { createHmac } = await import('node:crypto')
  const salt = 'old-salt'
  const h = (kind, value) => createHmac('sha256', salt).update(`${kind}:${value}`).digest('base64url').slice(0, 22)
  const id = randomUUID()
  const createdAt = Date.now() - 5 * 86_400_000
  const old = {
    version: 1,
    salt,
    reports: [{ id, problem: 'smell', districtId: 'center', lat: 47.79, lng: 67.71, approximate: false, address: 'ул. Есенберлина', comment: 'пахнет', createdAt, photo: true, owner: h('device', device(1)), votes: [{ voter: h('device', device(2)), who: h('ip', 'b') }] }],
    hits: [{ kind: 'report', who: h('ip', 'a'), t: Date.now() - 1000 }],
  }
  let reads = 0
  const { store, open } = await setup(t, { loadOld: async () => (reads++, old) })
  const second = open()
  const [list] = await Promise.all([store.list(), second.list()])
  assert.equal(reads, 1)
  assert.deepEqual(list, [{ id, problem: 'smell', districtId: 'center', lat: 47.79, lng: 67.71, approximate: false, address: 'ул. Есенберлина', comment: 'пахнет', createdAt, confirmations: 1, photo: `/api/photo?id=${id}` }])
  // Голос не считается заново, а удалить отчёт может только прежний автор
  assert.equal((await store.confirm({ id, on: true, device: device(2) }, 'z')).reports[0].confirmations, 1)
  await assert.rejects(store.remove({ id, device: device(2) }), code('forbidden'))
  assert.equal((await store.remove({ id, device: device(1) })).reports.length, 0)
  assert.equal((await open().list()).length, 0)
})

test('сбой при переносе не оставляет половину данных', async (t) => {
  let broken = true
  const { store, sql } = await setup(t, {
    loadOld: async () => {
      if (broken) throw new Error('нет связи')
      return null
    },
  })
  await assert.rejects(store.list(), /нет связи/)
  assert.equal((await sql("select to_regclass('reports') as t")).rows[0].t, null)
  broken = false
  assert.deepEqual(await store.list(), [])
})
