import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createStore } from '../api/_store.js'

/** Хранилище в памяти с задержками и проверкой ETag, как у Vercel Blob. */
export function memoryBackend(delay = 2) {
  let saved = null
  let etag = 0
  const photos = new Map()
  const wait = () => new Promise((r) => setTimeout(r, Math.random() * delay))
  return {
    photos,
    raw: () => saved,
    async read() {
      await wait()
      return saved && { doc: JSON.parse(saved), etag }
    },
    async write(doc, match) {
      await wait()
      if (saved ? match !== etag : match !== undefined) return false
      saved = JSON.stringify(doc)
      etag++
      return true
    },
    async putPhoto(id, bytes) {
      photos.set(id, bytes)
    },
    async delPhoto(id) {
      photos.delete(id)
    },
  }
}

const device = (n) => String(n).padStart(32, '0')
const report = (n, extra) => ({ device: device(n), problem: 'rust', districtId: 'm6', lat: 47.8, lng: 67.7, comment: `№${n}`, ...extra })
const code = (value) => (error) => error.code === value
const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]).toString('base64')

test('одновременные отчёты не теряются', async () => {
  const store = createStore(memoryBackend())
  await Promise.all(Array.from({ length: 6 }, (_, i) => store.create(report(i), `ip${i}`)))
  assert.equal((await store.list()).length, 6)
})

test('голос считается один раз, автор за себя не голосует', async () => {
  const store = createStore(memoryBackend())
  const { id } = await store.create(report(1), 'a')
  await store.confirm({ id, on: true, device: device(2) }, 'b')
  let { reports } = await store.confirm({ id, on: true, device: device(2) }, 'b')
  assert.equal(reports[0].confirmations, 1)
  await assert.rejects(store.confirm({ id, on: true, device: device(1) }, 'a'), code('bad'))
  ;({ reports } = await store.confirm({ id, on: false, device: device(2) }, 'b'))
  assert.equal(reports[0].confirmations, 0)
  for (let i = 10; i < 15; i++) await store.confirm({ id, on: true, device: device(i) }, 'one-ip')
  await assert.rejects(store.confirm({ id, on: true, device: device(15) }, 'one-ip'), code('rate'))
})

test('удаляет автор или владелец, вместе с фото', async () => {
  const backend = memoryBackend()
  const store = createStore(backend, { adminKey: 'secret' })
  const a = await store.create(report(1, { photo: jpeg }), 'a')
  assert.equal(backend.photos.size, 1)
  await assert.rejects(store.remove({ id: a.id, device: device(2) }), code('forbidden'))
  await assert.rejects(store.remove({ id: a.id, device: device(2) }, 'wrong'), code('forbidden'))
  await store.remove({ id: a.id, device: device(1) })
  assert.equal(backend.photos.size, 0)
  const b = await store.create(report(1), 'a')
  assert.equal((await store.remove({ id: b.id }, 'secret')).reports.length, 0)
  await assert.rejects(store.remove({ id: b.id }, 'secret'), code('gone'))
  // Без ключа в настройках прав владельца нет ни у кого
  const c = await createStore(backend).create(report(1), 'a')
  await assert.rejects(createStore(backend).remove({ id: c.id, device: device(3) }, ''), code('forbidden'))
})

test('плохие данные и спам не проходят', async () => {
  const store = createStore(memoryBackend())
  const wrong = [
    { problem: 'x' }, { lat: 10 }, { lat: '47.8' }, { districtId: '<b>' }, { device: 'abc' }, { comment: {} },
    { photo: 'data:image/svg+xml;base64,AAAA' }, { photo: 'data:image/jpeg;base64,AAAA' },
  ]
  for (const extra of wrong) await assert.rejects(store.create(report(1, extra), 'a'), code('bad'))
  await assert.rejects(store.create(null, 'a'), code('bad'))
  for (let i = 0; i < 10; i++) await store.create(report(i), 'spam')
  await assert.rejects(store.create(report(11), 'spam'), code('rate'))
  assert.equal((await store.create(report(1, { comment: 'x'.repeat(999) }), 'b')).reports[0].comment.length, 300)
})

test('служебные данные не уходят наружу', async () => {
  const backend = memoryBackend()
  const store = createStore(backend)
  await store.create(report(7), '10.1.2.3')
  assert.deepEqual(Object.keys((await store.list())[0]).sort(), ['address', 'approximate', 'comment', 'confirmations', 'createdAt', 'districtId', 'id', 'lat', 'lng', 'problem'])
  assert.ok(!backend.raw().includes('10.1.2.3') && !backend.raw().includes(device(7)))
})
