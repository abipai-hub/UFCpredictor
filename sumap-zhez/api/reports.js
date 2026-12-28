import { dangerouslyDeleteByTag } from '@vercel/functions'
import { blobPhotos, loadOldReports } from './_blob.js'
import { connect } from './_db.js'
import { ApiError, createStore } from './_store.js'

const TAG = 'reports'
const store = createStore({
  pool: connect(process.env.DATABASE_URL),
  photos: blobPhotos,
  adminKey: process.env.ADMIN_KEY,
  loadOld: loadOldReports,
})

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
const ipOf = (request) => request.headers.get('x-real-ip') ?? 'unknown'

async function answer(action) {
  try {
    return await action()
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.code }, error.status)
    if (error instanceof SyntaxError) return json({ error: 'bad' }, 400)
    console.error(error)
    return json({ error: 'server' }, 500)
  }
}

/** После записи сбрасываем кеш, чтобы остальные увидели изменение сразу. */
const mutate = (action, tags = []) =>
  answer(async () => {
    const result = await action()
    await dangerouslyDeleteByTag([TAG, ...tags]).catch((e) => console.error('cache purge', e))
    return json(result)
  })

export const GET = () =>
  answer(async () =>
    json({ reports: await store.list() }, 200, {
      // Пока никто ничего не записал, базу читаем раз в 15 минут: в перерывах она спит и не тратит лимит
      'Vercel-CDN-Cache-Control': 'public, max-age=900',
      'Vercel-Cache-Tag': TAG,
    }),
  )

export const POST = (request) => mutate(async () => store.create(await request.json(), ipOf(request)))
export const PATCH = (request) => mutate(async () => store.confirm(await request.json(), ipOf(request)))
export const DELETE = (request) =>
  answer(async () => {
    const body = await request.json()
    return mutate(() => store.remove(body, request.headers.get('x-admin-key')), [`photo-${body?.id}`])
  })
