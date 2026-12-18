import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { and, eq, inArray } from 'drizzle-orm'
import { adminMiddleware } from '@/lib/admin/auth/middleware'
import { getBucket, getDb } from '../../db/client'
import { catalogCases, catalogItems } from '../../db/schema'
import { getCatalogViews, toView } from '../catalog'
import { getAdminItemCases } from '../catalog/cases.server'
import { refreshRecommendations } from '../catalog/recommendation-snapshots.server'
import { readItemTranslations } from '../catalog/translations.server'
import type { Category } from '../catalog/view'
import { isBrowseCategory } from '../catalog/view'
import { getEnv } from '../env'
import { CONTENT_TYPES, createImageKey, sniffImageExtension } from './image'
import { writeItemName } from './item-names.server'
import { deleteCatalogItem } from './item-store.server'
import { logAdminOperation, serializeError } from './logging.server'
import type { CreateItemInput, UpdateItemInput } from './schema'
import {
  createItemSchema,
  deleteItemSchema,
  MAX_IMAGE_BYTES,
  setDeprecatedSchema,
  updateItemSchema,
} from './schema'

// 提交的 key 必须真实存在于 bucket，避免数据库指向不存在的图片
async function assertKeysExist(keys: (string | null | undefined)[]) {
  const bucket = await getBucket()
  const present = [...new Set(keys)].filter((key): key is string => !!key)
  const results = await Promise.all(
    present.map(async (key) => ({ exists: !!(await bucket.head(key)), key }))
  )
  const missing = results.find((result) => !result.exists)
  if (missing) {
    throw new Error(`图片不存在：${missing.key}`)
  }
}

// 旧图删除失败不影响本次保存，只留下孤儿文件
async function deleteObjects(
  keys: (string | null | undefined)[],
  operationId: string
) {
  const stale = [...new Set(keys)].filter((key): key is string => !!key)
  if (stale.length === 0) {
    return
  }
  try {
    // 已上传的素材图也可能被管理员作为成图案例引用。
    const db = await getDb()
    const shared = await db
      .select({ image: catalogCases.image })
      .from(catalogCases)
      .where(inArray(catalogCases.image, stale))
    const protectedKeys = new Set(shared.map((entry) => entry.image))
    const unused = stale.filter((key) => !protectedKeys.has(key))
    if (unused.length) {
      await (await getBucket()).delete(unused)
    }
  } catch (error) {
    console.warn({
      error: serializeError(error),
      event: 'image.cleanup_failed',
      keys: stale,
      operationId,
    })
  }
}

export const loadAdminItems = createServerFn()
  .middleware([adminMiddleware])
  .handler(async () => getCatalogViews(await getDb(), 'all'))

export const loadAdminItem = createServerFn()
  .middleware([adminMiddleware])
  .validator((id: number) => updateItemSchema.shape.id.parse(id))
  .handler(async ({ data: id }) => {
    const db = await getDb()
    const [row] = await db
      .select()
      .from(catalogItems)
      .where(eq(catalogItems.id, id))
      .limit(1)
    if (!row) {
      throw notFound()
    }
    const cases = isBrowseCategory(row.category)
      ? await getAdminItemCases(db, id)
      : []
    const translations = await readItemTranslations(db, id)
    return {
      ...toView(row),
      ...translations,
      cases,
      imageBaseUrl: getEnv().IMAGE_BASE_URL,
    }
  })

export const uploadImage = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((data: FormData) => {
    const file = data instanceof FormData ? data.get('file') : null
    if (!(file instanceof File)) {
      throw new Error('缺少图片文件')
    }
    return file
  })
  .handler(({ data: file }) =>
    logAdminOperation(
      'image.upload',
      { name: file.name, size: file.size, type: file.type },
      async () => {
        if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
          throw new Error('图片大小需在 10 MB 以内')
        }
        const bytes = new Uint8Array(await file.arrayBuffer())
        const extension = sniffImageExtension(bytes)
        if (!extension) {
          throw new Error('只支持 png、jpg、webp 图片')
        }
        const key = createImageKey(extension)
        await (await getBucket()).put(key, bytes, {
          httpMetadata: { contentType: CONTENT_TYPES[extension] },
        })
        return { key }
      }
    )
  )

function hairDescriptions(
  category: Category,
  data: UpdateItemInput | CreateItemInput
) {
  if (category !== 'hair') {
    return {}
  }
  const { descriptionEn, descriptionJa, descriptionZh } = data
  return { descriptionEn, descriptionJa, descriptionZh }
}

export const createItem = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: unknown) => createItemSchema.parse(input))
  .handler(({ data }) =>
    logAdminOperation('item.create', data, async () => {
      await assertKeysExist([data.image.key, data.skeleton])
      const now = new Date()
      const db = await getDb()
      const [created] = await db
        .insert(catalogItems)
        .values({
          category: data.category,
          createdAt: now,
          ...hairDescriptions(data.category, data),
          gender: data.gender,
          image: data.image.key,
          imageAspectRatio: data.image.aspectRatio,
          name: data.name,
          promptEn: data.promptEn,
          promptJa: data.promptJa,
          promptZh: data.promptZh,
          skeleton: data.skeleton ?? null,
          tags: data.tags,
          thumb: data.image.key,
          thumbAspectRatio: data.image.aspectRatio,
          updatedAt: now,
        })
        .returning({ id: catalogItems.id })
      await refreshRecommendations(db, data.category)
      return { id: created.id }
    })
  )

export const updateItem = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: unknown) => updateItemSchema.parse(input))
  .handler(({ data }) =>
    logAdminOperation('item.update', data, async (operationId) => {
      const db = await getDb()
      const [old] = await db
        .select()
        .from(catalogItems)
        .where(eq(catalogItems.id, data.id))
        .limit(1)
      if (!old) {
        throw new Error('素材不存在')
      }
      if (data.skeleton && old.category !== 'pose') {
        throw new Error('只有动作可以设置骨架图')
      }
      await assertKeysExist([data.image?.key, data.skeleton])

      // skeleton：undefined 保留，null 清除，字符串替换
      const skeleton =
        data.skeleton === undefined ? old.skeleton : data.skeleton
      const update = db
        .update(catalogItems)
        .set({
          ...hairDescriptions(old.category, data),
          gender: data.gender,
          name: data.name,
          promptEn: data.promptEn,
          promptJa: data.promptJa,
          promptZh: data.promptZh,
          skeleton,
          tags: data.tags,
          updatedAt: new Date(),
          ...(data.image && {
            image: data.image.key,
            imageAspectRatio: data.image.aspectRatio,
            thumb: data.image.key,
            thumbAspectRatio: data.image.aspectRatio,
          }),
        })
        .where(eq(catalogItems.id, data.id))

      const nameWrites = (['en', 'ja'] as const).flatMap((locale) => {
        const name = data.names?.[locale]
        return name === undefined
          ? []
          : [writeItemName(db, data.id, locale, name)]
      })
      await db.batch([update, ...nameWrites])

      if (!old.deprecated) {
        const rerank =
          old.gender !== data.gender ||
          JSON.stringify(old.tags) !== JSON.stringify(data.tags)
        if (rerank || old.name !== data.name || data.image) {
          await refreshRecommendations(db, old.category, rerank)
        }
      }

      // 数据库已指向新图，再清理被替换的旧对象
      await deleteObjects(
        [
          ...(data.image ? [old.image, old.thumb] : []),
          ...(skeleton === old.skeleton ? [] : [old.skeleton]),
        ],
        operationId
      )
      return { id: data.id }
    })
  )

export const setDeprecated = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: unknown) => setDeprecatedSchema.parse(input))
  .handler(({ data }) =>
    logAdminOperation('item.set_deprecated', data, async () => {
      const db = await getDb()
      const [changed] = await db
        .update(catalogItems)
        .set({ deprecated: data.deprecated, updatedAt: new Date() })
        .where(
          and(
            eq(catalogItems.id, data.id),
            eq(catalogItems.deprecated, !data.deprecated)
          )
        )
        .returning({ category: catalogItems.category })
      if (changed) {
        await refreshRecommendations(db, changed.category)
      }
      return { id: data.id }
    })
  )

export const deleteItem = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: unknown) => deleteItemSchema.parse(input))
  .handler(({ data }) =>
    logAdminOperation('item.delete', data, async () => {
      const db = await getDb()
      const deleted = await deleteCatalogItem(db, data)
      await refreshRecommendations(db, data.category)
      return deleted
    })
  )
