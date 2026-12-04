import { Database } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { searchAliases, translated } from '@/lib/catalog/translations'
import { itemPrompts } from '@/lib/catalog/view'

test('migration preserves tag identity, order and translations across legacy writes', () => {
  const db = new Database(':memory:')
  try {
    db.exec('PRAGMA foreign_keys=ON')
    const dir = new URL('../../../drizzle/', import.meta.url)
    for (const file of readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      if (file.startsWith('0007_')) {
        db.exec(`INSERT INTO catalog_items(category,name,prompt_en,prompt_zh,tags,gender,image,thumb)
          VALUES ('hair','造型','hair','发型','["短发","齐肩"]','any','a','a'),('hair','另一款','hair','发型','["短发"]','any','b','b')`)
      }
      db.exec(readFileSync(new URL(file, dir), 'utf8'))
    }
    const select = db.query(
      'SELECT i.item_id AS item,t.zh,i.position FROM catalog_item_tags i JOIN catalog_tags t ON i.tag_id=t.id ORDER BY i.item_id,i.position'
    )
    expect(select.all()).toEqual([
      { item: 1, zh: '短发', position: 0 },
      { item: 1, zh: '齐肩', position: 1 },
      { item: 2, zh: '短发', position: 0 },
    ])
    db.exec(`INSERT INTO catalog_tag_translations SELECT id,'ja','ショート' FROM catalog_tags WHERE zh='短发';
      UPDATE catalog_items SET tags='["新标签","短发"]' WHERE id=1`)
    expect(
      db
        .query(
          'SELECT count(*) AS n FROM catalog_item_tags i JOIN catalog_tag_translations t ON i.tag_id=t.tag_id'
        )
        .get()
    ).toEqual({ n: 2 })
    expect(select.all()).toContainEqual({ item: 1, zh: '新标签', position: 0 })
  } finally {
    db.close()
  }
})

test('fallback is per field, never via English; search includes all known aliases', () => {
  const tag = { id: 1, zh: '短发', ja: 'ショート', en: 'Short hair' }
  expect(translated('短发', { en: 'Short hair' }, 'ja')).toBe('短发')
  expect(translated(tag.zh, tag, 'ja')).toBe('ショート')
  expect(
    searchAliases({ name: '示例', names: { ja: '見本' }, tagEntries: [tag] })
  ).toEqual(['示例', '見本', '短发', 'Short hair', 'ショート'])
})

test('素材提示词保留所选语言，缺少日译时仅提供真实存在的中英文版本', () => {
  const item = {
    promptEn: 'short hair',
    promptJa: 'ショートヘア',
    promptZh: '短发',
  }
  expect(itemPrompts(item, 'ja').selected).toEqual({
    locale: 'ja',
    text: 'ショートヘア',
  })
  expect(itemPrompts(item, 'zh').selected.text).toBe('短发')
  expect(itemPrompts(item, 'en').selected.text).toBe('short hair')
  for (const promptJa of [undefined, '  ']) {
    const { selected, options } = itemPrompts({ ...item, promptJa }, 'ja')
    expect(selected).toEqual({ locale: 'en', text: 'short hair' })
    expect(options.map((option) => option.locale)).not.toContain('ja')
  }
})
