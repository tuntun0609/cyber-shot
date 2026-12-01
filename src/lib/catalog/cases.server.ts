import { and, desc, eq } from 'drizzle-orm'
import type { Db } from '../../db'
import { getBucket } from '../../db/client'
import { catalogCases } from '../../db/schema'
import { imageUrl } from './index'
import type { AdminCaseView, CaseView } from './view'

const caseFields = {
  featuredPriority: catalogCases.featuredPriority,
  id: catalogCases.id,
  image: catalogCases.image,
  prompt: catalogCases.prompt,
}
const caseOrder = [desc(catalogCases.featuredPriority), desc(catalogCases.id)]

async function toCaseView(
  row: Pick<typeof catalogCases.$inferSelect, keyof typeof caseFields>
): Promise<CaseView> {
  const path = row.image.split('/').map(encodeURIComponent).join('/')
  let imageSrc = imageUrl(path)
  // 开发时新上传的图片只在模拟 R2；导入的案例仍可能只在远程图床。
  if (
    process.env.NODE_ENV === 'development' &&
    row.image.startsWith('cyber-shot/') &&
    !imageSrc.startsWith('/') &&
    (await (await getBucket()).head(row.image))
  ) {
    imageSrc = `/${path}`
  }
  return {
    id: row.id,
    imageSrc,
    isFeatured: row.featuredPriority > 0,
    prompt: row.prompt,
  }
}

export async function getItemCases(db: Db, itemId: number) {
  const rows = await db
    .select(caseFields)
    .from(catalogCases)
    .where(
      and(eq(catalogCases.itemId, itemId), eq(catalogCases.status, 'approved'))
    )
    .orderBy(...caseOrder)
  return Promise.all(rows.map(toCaseView))
}

export async function getAdminItemCases(
  db: Db,
  itemId: number
): Promise<AdminCaseView[]> {
  const rows = await db
    .select({
      ...caseFields,
      authorId: catalogCases.authorId,
      status: catalogCases.status,
    })
    .from(catalogCases)
    .where(eq(catalogCases.itemId, itemId))
    .orderBy(...caseOrder)
  return Promise.all(
    rows.map(async (entry) => ({
      ...(await toCaseView(entry)),
      authorId: entry.authorId,
      featuredPriority: entry.featuredPriority,
      status: entry.status,
    }))
  )
}
