import { createFileRoute } from '@tanstack/react-router'
import { getItem, imageUrl } from '@/lib/catalog'

const ITEM_ID = /^[1-9]\d{0,9}$/u
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

export const Route = createFileRoute('/api/hair-image/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const item = ITEM_ID.test(params.id)
          ? await getItem('hair', Number(params.id))
          : undefined
        if (!item || item.deprecated) {
          return new Response(null, { status: 404 })
        }

        const src = imageUrl(item.image)
        if (src.startsWith('/')) {
          return new Response(null, { headers: { location: src }, status: 302 })
        }
        // 图床允许展示但不一定允许跨域读取。只转发库中发型的原图，不接受外部 URL。
        const image = await fetch(src)
        const type = image.headers.get('content-type')?.split(';')[0]
        if (!(image.ok && type && IMAGE_TYPES.has(type))) {
          return new Response(null, { status: 502 })
        }
        return new Response(image.body, {
          headers: {
            'content-type': type,
            'x-content-type-options': 'nosniff',
          },
        })
      },
    },
  },
})
