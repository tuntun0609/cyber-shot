import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('图片迁移只替换首段目录，保留本地绝对路径、其他目录和空值', () => {
  const migration = readFileSync(
    new URL('../../drizzle/0009_portraitbase_image_keys.sql', import.meta.url),
    'utf8'
  )
  const db = new Database(':memory:')
  try {
    db.exec(`
      CREATE TABLE catalog_items (image TEXT, thumb TEXT, skeleton TEXT);
      CREATE TABLE catalog_cases (image TEXT);
      INSERT INTO catalog_items VALUES
        ('cyber-shot/a.jpg', '/cyber-shot/a.webp', NULL),
        ('other/cyber-shot/b.jpg', 'portraitbase/b.webp', 'cyber-shot/b.png');
      INSERT INTO catalog_cases VALUES
        ('cyber-shot/示例 1.jpg'), ('/cyber-shot/local/cyber-shot/c.png'), ('other/c.jpg');
    `)
    db.exec(migration)
    expect(
      db.query('SELECT * FROM catalog_items ORDER BY rowid').values()
    ).toEqual([
      ['portraitbase/a.jpg', '/portraitbase/a.webp', null],
      ['other/cyber-shot/b.jpg', 'portraitbase/b.webp', 'portraitbase/b.png'],
    ])
    expect(
      db.query('SELECT image FROM catalog_cases ORDER BY rowid').values()
    ).toEqual([
      ['portraitbase/示例 1.jpg'],
      ['/portraitbase/local/cyber-shot/c.png'],
      ['other/c.jpg'],
    ])
    db.exec(migration)
    expect(db.query('SELECT changes()').values()).toEqual([[0]])
  } finally {
    db.close()
  }
})
