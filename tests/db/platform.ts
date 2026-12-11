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
