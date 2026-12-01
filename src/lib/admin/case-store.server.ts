import { and, eq } from 'drizzle-orm'
import type { Db } from '../../db'
import { catalogCases, catalogItems } from '../../db/schema'
import { isBrowseCategory } from '../catalog/view'

interface CaseRef {
  id: number
  itemId: number
}

function belongsToItem({ id, itemId }: CaseRef) {
  return and(eq(catalogCases.id, id), eq(catalogCases.itemId, itemId))
}

export async function addAdminCase(
  db: Db,
  {
    adminUserId,
    ...entry
  }: {
    adminUserId: string
    featuredPriority?: number
    image: string
    itemId: number
    prompt: string | null
  }
) {
  const item = await db
    .select({ category: catalogItems.category })
    .from(catalogItems)
    .where(eq(catalogItems.id, entry.itemId))
    .get()
  if (!(item && isBrowseCategory(item.category))) {
    throw new Error('只能为已有的发型或姿势素材添加案例')
  }
  const [created] = await db
    .insert(catalogCases)
    .values({
      ...entry,
      authorId: adminUserId,
      reviewedAt: new Date(),
      reviewedBy: adminUserId,
      status: 'approved',
    })
    .onConflictDoNothing({ target: [catalogCases.image, catalogCases.itemId] })
    .returning({ id: catalogCases.id })
  if (!created) {
    throw new Error('当前素材已添加过这张图片')
  }
  return created
}

export async function editCase(
  db: Db,
  entry: CaseRef & { featuredPriority?: number; prompt: string | null }
) {
  const [updated] = await db
    .update(catalogCases)
    .set({ featuredPriority: entry.featuredPriority, prompt: entry.prompt })
    .where(belongsToItem(entry))
    .returning({ id: catalogCases.id })
  if (!updated) {
    throw new Error('当前素材中不存在此案例')
  }
  return updated
}

export async function deleteCase(db: Db, entry: CaseRef) {
  const [deleted] = await db
    .delete(catalogCases)
    .where(belongsToItem(entry))
    .returning({ id: catalogCases.id })
  if (!deleted) {
    throw new Error('当前素材中不存在此案例')
  }
  return deleted
}
