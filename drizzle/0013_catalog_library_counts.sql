CREATE TABLE `catalog_library_counts` (
	`id` integer PRIMARY KEY NOT NULL,
	`hair` integer NOT NULL,
	`pose` integer NOT NULL,
	CONSTRAINT "library_counts_id_check" CHECK("catalog_library_counts"."id" = 1),
	CONSTRAINT "library_counts_nonnegative" CHECK("catalog_library_counts"."hair" >= 0 AND "catalog_library_counts"."pose" >= 0)
);
--> statement-breakpoint
-- 迁移时只扫描一次已有素材，空库也会生成一行。
INSERT INTO catalog_library_counts (id, hair, pose)
SELECT 1,
  count(CASE WHEN category = 'hair' THEN 1 END),
  count(CASE WHEN category = 'pose' THEN 1 END)
FROM catalog_items WHERE deprecated = 0;
--> statement-breakpoint
CREATE TRIGGER catalog_library_counts_after_insert
AFTER INSERT ON catalog_items
WHEN NEW.deprecated = 0 AND NEW.category IN ('hair', 'pose')
BEGIN
  UPDATE catalog_library_counts
  SET hair = hair + (NEW.category = 'hair'),
      pose = pose + (NEW.category = 'pose')
  WHERE id = 1;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_library_counts_after_delete
AFTER DELETE ON catalog_items
WHEN OLD.deprecated = 0 AND OLD.category IN ('hair', 'pose')
BEGIN
  UPDATE catalog_library_counts
  SET hair = hair - (OLD.category = 'hair'),
      pose = pose - (OLD.category = 'pose')
  WHERE id = 1;
END;
--> statement-breakpoint
-- 分类和上下架状态可以同时改变。扣除旧记录的贡献，再加上新记录的贡献。
CREATE TRIGGER catalog_library_counts_after_update
AFTER UPDATE OF category, deprecated ON catalog_items
WHEN (OLD.category <> NEW.category OR OLD.deprecated <> NEW.deprecated)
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
