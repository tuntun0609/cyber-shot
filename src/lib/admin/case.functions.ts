import { createServerFn } from '@tanstack/react-start'
import { getBucket, getDb } from '../../db/client'
import { getEnv } from '../env'
import {
  deleteCaseSchema,
  resolveCaseImage,
  saveCaseSchema,
} from './case-schema'
import { addAdminCase, deleteCase, editCase } from './case-store.server'
import { logAdminOperation } from './logging.server'
import { adminMiddleware } from './middleware'

export const saveCatalogCase = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: unknown) => saveCaseSchema.parse(input))
  .handler(({ context, data }) =>
    logAdminOperation(
      'case.save',
      { mode: data.mode, itemId: data.itemId },
      async () => {
        const db = await getDb()
        if (data.mode === 'edit') {
          return editCase(db, data)
        }
        const image = resolveCaseImage(data.image, getEnv().IMAGE_BASE_URL)
        if (!(await (await getBucket()).head(image))) {
          throw new Error('未在图床找到这张图片，请检查原图地址')
        }
        return addAdminCase(db, {
          adminUserId: context.adminUserId,
          featuredPriority: data.featuredPriority,
          image,
          itemId: data.itemId,
          prompt: data.prompt,
        })
      }
    )
  )

export const deleteCatalogCase = createServerFn({ method: 'POST' })
  .middleware([adminMiddleware])
  .validator((input: unknown) => deleteCaseSchema.parse(input))
  .handler(({ data }) =>
    logAdminOperation('case.delete', data, async () =>
      deleteCase(await getDb(), data)
    )
  )
