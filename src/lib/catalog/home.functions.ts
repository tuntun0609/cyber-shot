import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getDb } from '@/db/client'
import { getItem, toView } from './index'
import { getLikeCount } from './likes/likes.server'
import { readItemTranslations } from './translations.server'

const previewParams = z.object({
  category: z.enum(['hair', 'pose']),
  id: z.number().int().positive(),
})

export const loadHomePreview = createServerFn()
  .validator((input: { category: string; id: number }) =>
    previewParams.parse(input)
  )
  .handler(async ({ data: { category, id } }) => {
    let item = await getItem(category, id)
    // 本地导入的同一张精选姿势编号为 115。
    if (
      !item &&
      process.env.NODE_ENV === 'development' &&
      category === 'pose' &&
      id === 136
    ) {
      const local = await getItem(category, 115)
      if (local?.name === '俯拍仰面扶头近景') {
        item = local
      }
    }
    if (!item || item.deprecated) {
      return null
    }
    const db = await getDb()
    const [translations, likeCount] = await Promise.all([
      readItemTranslations(db, item.id),
      getLikeCount(db, item.id),
    ])
    return { ...toView(item), ...translations, likeCount }
  })
