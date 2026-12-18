import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { PlatformProxy } from 'wrangler'
import { getPlatformProxy } from 'wrangler'

export type TestPlatform = PlatformProxy<{ DB: D1Database; BUCKET: R2Bucket }>

export function createTestPlatform(): Promise<TestPlatform> {
  return getPlatformProxy({
    configPath: fileURLToPath(new URL('./wrangler.json', import.meta.url)),
    persist: false,
    remoteBindings: false,
    envFiles: [],
  })
}

const migrations = new URL('../../drizzle/', import.meta.url)
export const migrationFiles = readdirSync(migrations)
  .filter((name) => name.endsWith('.sql'))
  .sort()

export function migrate(db: D1Database, files = migrationFiles) {
  return db.batch(
    files.flatMap((file) =>
      readFileSync(new URL(file, migrations), 'utf8')
        .split('--> statement-breakpoint')
        .map((statement) => db.prepare(statement.trim()))
    )
  )
}

// 旧版迁移测试必须只写当时已有的列，不能用最新 schema 补齐 INSERT 列表。
export function seedLegacyItems(
  db: D1Database,
  items: {
    id: number
    category: string
    gender: string
    name: string
    promptEn: string
    promptZh: string
    image: string
    thumb: string
    deprecated?: boolean
    tags?: string[]
  }[]
) {
  const insert = db.prepare(`INSERT INTO catalog_items
    (id, category, gender, name, prompt_en, prompt_zh, image, thumb, deprecated, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  return db.batch(
    items.map((item) =>
      insert.bind(
        item.id,
        item.category,
        item.gender,
        item.name,
        item.promptEn,
        item.promptZh,
        item.image,
        item.thumb,
        Number(item.deprecated ?? false),
        JSON.stringify(item.tags ?? [])
      )
    )
  )
}
