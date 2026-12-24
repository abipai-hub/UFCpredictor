import { BlobPreconditionFailedError, del, get, put } from '@vercel/blob'

const DOC = 'data/reports.json'
export const photoPath = (id) => `photos/${id}.jpg`

export const blobBackend = {
  async read() {
    const found = await get(DOC, { access: 'private', useCache: false })
    if (!found || found.statusCode !== 200) return null
    return { doc: await new Response(found.stream).json(), etag: found.blob.etag }
  },

  async write(doc, etag) {
    try {
      await put(DOC, JSON.stringify(doc), {
        access: 'private',
        contentType: 'application/json',
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      })
      return true
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false
      // Первая запись: документ только что создал кто-то другой, прочитаем его
      if (!etag && /already exists/i.test(String(error?.message))) return false
      throw error
    }
  },

  putPhoto: (id, bytes) => put(photoPath(id), bytes, { access: 'private', contentType: 'image/jpeg' }),
  delPhoto: (id) => del(photoPath(id)),
}
