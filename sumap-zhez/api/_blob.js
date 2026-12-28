import { del, get, put } from '@vercel/blob'

export const photoPath = (id) => `photos/${id}.jpg`

export const blobPhotos = {
  put: (id, bytes) => put(photoPath(id), bytes, { access: 'private', contentType: 'image/jpeg' }),
  remove: (id) => del(photoPath(id)),
}

/** Файл, в котором отчёты лежали до Postgres. Читается один раз, при создании таблиц. */
export async function loadOldReports() {
  const found = await get('data/reports.json', { access: 'private', useCache: false })
  if (!found) return null
  if (found.statusCode !== 200) throw new Error(`Старый файл с отчётами не прочитан: ${found.statusCode}`)
  return new Response(found.stream).json()
}
