import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('点赞数迁移回填已有喜欢，之后随实际增删同步，重复喜欢不计数', () => {
  const migration = readFileSync(
    new URL('../../drizzle/0012_item_like_count.sql', import.meta.url),
    'utf8'
  )
  const db = new Database(':memory:')
  try {
    db.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE catalog_items (id INTEGER PRIMARY KEY);
      CREATE TABLE catalog_item_likes (
        item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        PRIMARY KEY (item_id, user_id)
      );
      INSERT INTO catalog_items VALUES (1), (2), (3);
      INSERT INTO catalog_item_likes VALUES (1, 'a'), (1, 'b'), (2, 'a');
    `)
    db.exec(migration.replaceAll('--> statement-breakpoint', ''))
    const counts = () =>
      db.query('SELECT id, like_count FROM catalog_items ORDER BY id').values()
    expect(counts()).toEqual([
      [1, 2],
      [2, 1],
      [3, 0],
    ])
    db.exec(`
      INSERT INTO catalog_item_likes VALUES (3, 'a');
      INSERT INTO catalog_item_likes VALUES (3, 'a') ON CONFLICT DO NOTHING;
      DELETE FROM catalog_item_likes WHERE item_id = 1 AND user_id = 'a';
      DELETE FROM catalog_item_likes WHERE item_id = 1 AND user_id = 'missing';
      DELETE FROM catalog_items WHERE id = 2;
    `)
    expect(counts()).toEqual([
      [1, 1],
      [3, 1],
    ])
  } finally {
    db.close()
  }
})
