import { dangerouslyDeleteByTag } from '@vercel/functions'
import { blobBackend } from './_blob.js'
import { ApiError, createStore } from './_store.js'

const TAG = 'reports'
const store = createStore(blobBackend, { adminKey: process.env.ADMIN_KEY })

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
      // Хранилище читаем не чаще раза в 5 минут, пока никто ничего не записал
      'Vercel-CDN-Cache-Control': 'public, max-age=300',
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
