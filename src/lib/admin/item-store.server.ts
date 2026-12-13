import { and, eq } from 'drizzle-orm'
import type { Db } from '@/db'
import type { CatalogRow } from '@/db/schema'
import { catalogItems } from '@/db/schema'

export async function deleteCatalogItem(
  db: Db,
  { category, id }: Pick<CatalogRow, 'category' | 'id'>
) {
  // D1 外键级联清理关联记录。图床文件可能被其他素材、案例或文章引用，保留原文件。
  const [deleted] = await db
    .delete(catalogItems)
    .where(and(eq(catalogItems.id, id), eq(catalogItems.category, category)))
    .returning({ id: catalogItems.id })
  if (!deleted) {
    throw new Error('素材不存在或已被删除')
  }
  return deleted
}
