import { auth } from '@clerk/tanstack-react-start/server'
import { createMiddleware, createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { z } from 'zod'
import { getDb } from '../../db/client'
import { getItemLike, getMyLikes, setItemLike } from './likes.server'

const signedIn = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    setResponseHeader('Cache-Control', 'private, no-store')
    const { userId } = await auth()
    if (!userId) {
      throw new Error('请先登录')
    }
    return next({ context: { userId } })
  }
)

const itemId = z.number().int().positive()
const likeInput = z.object({ itemId, liked: z.boolean() })

export const loadItemLike = createServerFn()
  .middleware([signedIn])
  .validator((id: number) => itemId.parse(id))
  .handler(async ({ context, data }) =>
    getItemLike(await getDb(), context.userId, data)
  )

export const saveItemLike = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator((input: z.infer<typeof likeInput>) => likeInput.parse(input))
  .handler(async ({ context, data }) =>
    setItemLike(await getDb(), context.userId, data.itemId, data.liked)
  )

export const loadMyLikes = createServerFn()
  .middleware([signedIn])
  .handler(async ({ context }) => getMyLikes(await getDb(), context.userId))
