CREATE TABLE `catalog_translation_snapshots` (
	`id` integer PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "translation_snapshot_id_check" CHECK("catalog_translation_snapshots"."id" IN (1, 2)),
	CONSTRAINT "translation_snapshot_payload_check" CHECK(json_valid("catalog_translation_snapshots"."payload") AND json_type("catalog_translation_snapshots"."payload") = 'object')
);

--> statement-breakpoint
-- 1 按素材 ID 存译名，2 按中文标签存原文和译名。仅在缺行时执行对应的聚合。
CREATE VIEW catalog_missing_translation_snapshots (id, payload, updated_at) AS
SELECT 1, (
  SELECT json_group_object(item_id, json(names))
  FROM (
    SELECT item_id, json_group_object(locale, name) AS names
    FROM catalog_item_translations
    GROUP BY item_id
  )
), unixepoch() * 1000
WHERE NOT EXISTS (SELECT 1 FROM catalog_translation_snapshots WHERE id = 1)
UNION ALL
SELECT 2, (
  SELECT json_group_object(t.zh, json_patch(
    json_object('id', t.id, 'zh', t.zh),
    (SELECT json_group_object(locale, label)
     FROM catalog_tag_translations WHERE tag_id = t.id AND label <> '')
  ))
  FROM catalog_tags t
), unixepoch() * 1000
WHERE NOT EXISTS (SELECT 1 FROM catalog_translation_snapshots WHERE id = 2);
--> statement-breakpoint
INSERT INTO catalog_translation_snapshots (id, payload, updated_at)
SELECT id, payload, updated_at FROM catalog_missing_translation_snapshots;
--> statement-breakpoint
CREATE TRIGGER catalog_item_translations_invalidate_after_insert
AFTER INSERT ON catalog_item_translations BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 1;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_item_translations_invalidate_after_update
AFTER UPDATE ON catalog_item_translations BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 1;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_item_translations_invalidate_after_delete
AFTER DELETE ON catalog_item_translations BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 1;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tags_invalidate_after_insert
AFTER INSERT ON catalog_tags BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 2;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tags_invalidate_after_update
AFTER UPDATE ON catalog_tags BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 2;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tags_invalidate_after_delete
AFTER DELETE ON catalog_tags BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 2;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tag_translations_invalidate_after_insert
AFTER INSERT ON catalog_tag_translations BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 2;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tag_translations_invalidate_after_update
AFTER UPDATE ON catalog_tag_translations BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 2;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tag_translations_invalidate_after_delete
AFTER DELETE ON catalog_tag_translations BEGIN
  DELETE FROM catalog_translation_snapshots WHERE id = 2;
END;
