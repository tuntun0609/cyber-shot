ALTER TABLE `catalog_items` ADD `like_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE catalog_items SET like_count = (
  SELECT count(*) FROM catalog_item_likes WHERE item_id = catalog_items.id
);
--> statement-breakpoint
-- 重复喜欢被 ON CONFLICT 忽略时不会触发，计数只随实际增删变化。
CREATE TRIGGER catalog_item_likes_count_after_insert
AFTER INSERT ON catalog_item_likes BEGIN
  UPDATE catalog_items SET like_count = like_count + 1 WHERE id = NEW.item_id;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_item_likes_count_after_delete
AFTER DELETE ON catalog_item_likes BEGIN
  UPDATE catalog_items SET like_count = like_count - 1 WHERE id = OLD.item_id;
END;
