ALTER TABLE `catalog_library_counts` ADD `max_item_id` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
-- 只在校准时读取素材索引，首页仍然按主键查统计表。
CREATE VIEW catalog_library_totals (hair, pose, max_item_id) AS
SELECT
  (SELECT count(*) FROM catalog_items WHERE category = 'hair' AND deprecated = 0),
  (SELECT count(*) FROM catalog_items WHERE category = 'pose' AND deprecated = 0),
  (SELECT coalesce(max(id), 0) FROM catalog_items);
--> statement-breakpoint
-- 同时修复旧触发器造成的偏差及缺失的统计行。
INSERT INTO catalog_library_counts (id, hair, pose, max_item_id)
SELECT 1, hair, pose, max_item_id FROM catalog_library_totals WHERE true
ON CONFLICT(id) DO UPDATE SET
  hair = excluded.hair, pose = excluded.pose, max_item_id = excluded.max_item_id;
--> statement-breakpoint
DROP TRIGGER catalog_library_counts_after_insert;
--> statement-breakpoint
CREATE TRIGGER catalog_library_counts_after_insert
AFTER INSERT ON catalog_items
BEGIN
  -- REPLACE 隐式删除旧行时可能不触发 DELETE。旧 ID 即使被身材或下架素材覆盖也要校准。
  UPDATE catalog_library_counts
  SET (hair, pose) = (SELECT hair, pose FROM catalog_library_totals)
  WHERE id = 1 AND NEW.id <= max_item_id;

  -- 正常自增插入只更新一行，两个分支互斥。
  UPDATE catalog_library_counts
  SET hair = hair + (NEW.deprecated = 0 AND NEW.category = 'hair'),
      pose = pose + (NEW.deprecated = 0 AND NEW.category = 'pose'),
      max_item_id = NEW.id
  WHERE id = 1 AND NEW.id > max_item_id;
END;
--> statement-breakpoint
DROP TRIGGER catalog_library_counts_after_update;
--> statement-breakpoint
-- UPDATE OR REPLACE 修改主键也可能覆盖另一条素材，包括通过 rowid 改写主键。
CREATE TRIGGER catalog_library_counts_after_id_change
AFTER UPDATE ON catalog_items
WHEN OLD.id <> NEW.id
BEGIN
  UPDATE catalog_library_counts
  SET (hair, pose, max_item_id) = (SELECT hair, pose, max_item_id FROM catalog_library_totals)
  WHERE id = 1;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_library_counts_after_update
AFTER UPDATE OF category, deprecated ON catalog_items
WHEN OLD.id = NEW.id AND (OLD.category <> NEW.category OR OLD.deprecated <> NEW.deprecated)
  AND ((OLD.deprecated = 0 AND OLD.category IN ('hair', 'pose'))
    OR (NEW.deprecated = 0 AND NEW.category IN ('hair', 'pose')))
BEGIN
  UPDATE catalog_library_counts
  SET hair = hair - (OLD.deprecated = 0 AND OLD.category = 'hair')
                  + (NEW.deprecated = 0 AND NEW.category = 'hair'),
      pose = pose - (OLD.deprecated = 0 AND OLD.category = 'pose')
                  + (NEW.deprecated = 0 AND NEW.category = 'pose')
  WHERE id = 1;
END;
