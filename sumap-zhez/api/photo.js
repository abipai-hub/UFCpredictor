import { get } from '@vercel/blob'
import { photoPath } from './_blob.js'

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response('Not found', { status: 404 })
  const found = await get(photoPath(id), { access: 'private' })
  if (!found || found.statusCode !== 200) return new Response('Not found', { status: 404 })
  return new Response(found.stream, {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=3600',
      'Vercel-CDN-Cache-Control': 'public, max-age=86400',
      'Vercel-Cache-Tag': `photo-${id}`,
    },
  })
}
