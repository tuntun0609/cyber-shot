import { and, desc, eq } from 'drizzle-orm'
import type { Db } from '../../db'
import { getBucket } from '../../db/client'
import { catalogCases } from '../../db/schema'
import { imageUrl } from './index'
import type { AdminCaseView, CaseView } from './view'

const publicFields = {
  id: catalogCases.id,
  image: catalogCases.image,
  prompt: catalogCases.prompt,
}

async function toCaseView(
  row: Pick<typeof catalogCases.$inferSelect, keyof typeof publicFields>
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
  return { id: row.id, imageSrc, prompt: row.prompt }
}

export async function getItemCases(db: Db, itemId: number) {
  const rows = await db
    .select(publicFields)
    .from(catalogCases)
    .where(
      and(eq(catalogCases.itemId, itemId), eq(catalogCases.status, 'approved'))
    )
    .orderBy(desc(catalogCases.id))
  return Promise.all(rows.map(toCaseView))
}

export async function getAdminItemCases(
  db: Db,
  itemId: number
): Promise<AdminCaseView[]> {
  const rows = await db
    .select({
      ...publicFields,
      authorId: catalogCases.authorId,
      status: catalogCases.status,
    })
    .from(catalogCases)
    .where(eq(catalogCases.itemId, itemId))
    .orderBy(desc(catalogCases.id))
  return Promise.all(
    rows.map(async (entry) => ({
      ...(await toCaseView(entry)),
      authorId: entry.authorId,
      status: entry.status,
    }))
  )
}
