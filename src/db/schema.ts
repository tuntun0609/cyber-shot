import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

export const catalogItems = sqliteTable(
  'catalog_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    category: text('category', { enum: ['hair', 'body', 'pose'] }).notNull(),
    name: text('name').notNull(),
    descriptionZh: text('description_zh'),
    descriptionEn: text('description_en'),
    descriptionJa: text('description_ja'),
    promptEn: text('prompt_en').notNull(),
    promptJa: text('prompt_ja'),
    promptZh: text('prompt_zh').notNull(),
    tags: text('tags', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    gender: text('gender', { enum: ['female', 'male', 'any'] }).notNull(),
    image: text('image').notNull(),
    thumb: text('thumb').notNull(),
    imageAspectRatio: real('image_aspect_ratio'),
    thumbAspectRatio: real('thumb_aspect_ratio'),
    skeleton: text('skeleton'),
    deprecated: integer('deprecated', { mode: 'boolean' })
      .notNull()
      .default(false),
    // 由 catalog_item_likes 的触发器维护，列表无需聚合点赞表
    likeCount: integer('like_count').notNull().default(0),
    // 毫秒时间戳；默认值 0 仅用于迁移已有行，写入时由服务端显式设置
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`0`),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`0`),
  },
  (table) => [
    index('catalog_items_category_idx').on(table.category, table.deprecated),
    index('catalog_items_live_id_idx')
      .on(table.id)
      .where(sql`${table.deprecated} = 0`),
    check(
      'catalog_items_category_check',
      sql`${table.category} IN ('hair','body','pose')`
    ),
    check(
      'catalog_items_gender_check',
      sql`${table.gender} IN ('female','male','any')`
    ),
    check('catalog_items_name_check', sql`length(${table.name}) > 0`),
    check('catalog_items_prompt_en_check', sql`length(${table.promptEn}) > 0`),
    check('catalog_items_prompt_zh_check', sql`length(${table.promptZh}) > 0`),
    check('catalog_items_tags_check', sql`json_valid(${table.tags})`),
    check('catalog_items_image_check', sql`length(${table.image}) > 0`),
    check('catalog_items_thumb_check', sql`length(${table.thumb}) > 0`),
    check(
      'catalog_items_image_ratio_check',
      sql`${table.imageAspectRatio} IS NULL OR ${table.imageAspectRatio} > 0`
    ),
    check(
      'catalog_items_thumb_ratio_check',
      sql`${table.thumbAspectRatio} IS NULL OR ${table.thumbAspectRatio} > 0`
    ),
    check(
      'catalog_items_skeleton_check',
      sql`${table.skeleton} IS NULL OR ${table.category} = 'pose'`
    ),
  ]
)

export type CatalogRow = typeof catalogItems.$inferSelect

// 1 为发型，2 为姿势。卡片由触发器维护，排名只在影响相似度的字段变化时失效。
export const recommendationSnapshots = sqliteTable(
  'catalog_recommendation_snapshots',
  {
    id: integer('id').primaryKey(),
    cards: text('cards').notNull(),
    related: text('related'),
    revision: integer('revision').notNull().default(0),
  },
  (t) => [
    check('recommendation_snapshot_id_check', sql`${t.id} IN (1, 2)`),
    check('recommendation_cards_check', sql`json_type(${t.cards}) = 'object'`),
    check(
      'recommendation_related_check',
      sql`json_type(${t.related}) = 'object'`
    ),
  ]
)

// 仅保留 id = 1，计数由 catalog_items 上的触发器维护。
export const catalogLibraryCounts = sqliteTable(
  'catalog_library_counts',
  {
    id: integer('id').primaryKey(),
    hair: integer('hair').notNull(),
    pose: integer('pose').notNull(),
    // 超过此上界的 ID 一定是新增，删除时无需回退。
    maxItemId: integer('max_item_id').notNull().default(0),
  },
  (t) => [
    check('library_counts_id_check', sql`${t.id} = 1`),
    check('library_counts_nonnegative', sql`${t.hair} >= 0 AND ${t.pose} >= 0`),
  ]
)

export const catalogTags = sqliteTable('catalog_tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  zh: text('zh').notNull().unique(),
})

export const translationSnapshots = sqliteTable(
  'catalog_translation_snapshots',
  {
    id: integer('id').primaryKey(),
    payload: text('payload').notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [
    check('translation_snapshot_id_check', sql`${t.id} IN (1, 2)`),
    check(
      'translation_snapshot_payload_check',
      sql`json_valid(${t.payload}) AND json_type(${t.payload}) = 'object'`
    ),
  ]
)

const translationLocale = () => text('locale', { enum: ['ja', 'en'] }).notNull()

export const tagTranslations = sqliteTable(
  'catalog_tag_translations',
  {
    tagId: integer('tag_id')
      .notNull()
      .references(() => catalogTags.id, { onDelete: 'cascade' }),
    locale: translationLocale(),
    label: text('label').notNull(),
  },
  (t) => [primaryKey({ columns: [t.tagId, t.locale] })]
)

export const itemTranslations = sqliteTable(
  'catalog_item_translations',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => catalogItems.id, { onDelete: 'cascade' }),
    locale: translationLocale(),
    name: text('name').notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.locale] })]
)

export const itemTags = sqliteTable(
  'catalog_item_tags',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => catalogItems.id, { onDelete: 'cascade' }),
    tagId: integer('tag_id')
      .notNull()
      .references(() => catalogTags.id),
    position: integer('position').notNull(),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.tagId] })]
)

export const catalogItemLikes = sqliteTable(
  'catalog_item_likes',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => catalogItems.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.itemId, table.userId] }),
    index('catalog_item_likes_user_time_idx').on(table.userId, table.createdAt),
  ]
)

export const catalogCases = sqliteTable(
  'catalog_cases',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    itemId: integer('item_id')
      .notNull()
      .references(() => catalogItems.id, { onDelete: 'cascade' }),
    // 旧案例没有记录作者；新案例由服务端填入已验证的 Clerk userId。
    authorId: text('author_id'),
    image: text('image').notNull(),
    prompt: text('prompt'),
    featuredPriority: integer('featured_priority').notNull().default(0),
    status: text('status', { enum: ['pending', 'approved', 'rejected'] })
      .notNull()
      .default('pending'),
    reviewedBy: text('reviewed_by'),
    reviewedAt: integer('reviewed_at', { mode: 'timestamp_ms' }),
  },
  (table) => [
    index('catalog_cases_item_idx').on(table.itemId),
    uniqueIndex('catalog_cases_image_item_unique').on(
      table.image,
      table.itemId
    ),
    check(
      'catalog_cases_status_check',
      sql`${table.status} IN ('pending','approved','rejected')`
    ),
    check(
      'catalog_cases_featured_priority_check',
      sql`typeof(${table.featuredPriority}) = 'integer' AND ${table.featuredPriority} BETWEEN 0 AND 9007199254740991`
    ),
  ]
)
