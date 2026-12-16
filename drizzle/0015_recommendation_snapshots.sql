CREATE TABLE `catalog_recommendation_snapshots` (
	`id` integer PRIMARY KEY NOT NULL,
	`cards` text NOT NULL,
	`related` text,
	`revision` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "recommendation_snapshot_id_check" CHECK("catalog_recommendation_snapshots"."id" IN (1, 2)),
	CONSTRAINT "recommendation_cards_check" CHECK(json_type("catalog_recommendation_snapshots"."cards") = 'object'),
	CONSTRAINT "recommendation_related_check" CHECK(json_type("catalog_recommendation_snapshots"."related") = 'object')
);

--> statement-breakpoint
-- 快照只包含在架卡片，翻译沿用现有词典。增量更新时通过素材主键读取一张卡片。
CREATE VIEW catalog_recommendation_cards AS
SELECT id, category, json_object(
  'id', id, 'name', name, 'gender', gender, 'tags', json(tags),
  'thumb', thumb, 'thumbAspectRatio', thumb_aspect_ratio
) AS card
FROM catalog_items WHERE deprecated = 0 AND category IN ('hair', 'pose');
--> statement-breakpoint
INSERT INTO catalog_recommendation_snapshots (id, cards)
VALUES
  (1, (SELECT json_group_object(id, json(card)) FROM catalog_recommendation_cards WHERE category = 'hair')),
  (2, (SELECT json_group_object(id, json(card)) FROM catalog_recommendation_cards WHERE category = 'pose'));
--> statement-breakpoint
CREATE TRIGGER catalog_recommendations_insert AFTER INSERT ON catalog_items
BEGIN
  -- INSERT OR REPLACE 的隐式删除可能不会触发 DELETE，清理被覆盖的旧分类。
  UPDATE catalog_recommendation_snapshots
  SET cards = json_remove(cards, '$.' || NEW.id), related = NULL, revision = revision + 1
  WHERE id <> CASE WHEN NEW.deprecated THEN 0 WHEN NEW.category = 'hair' THEN 1 WHEN NEW.category = 'pose' THEN 2 ELSE 0 END
    AND json_type(cards, '$.' || NEW.id) IS NOT NULL;

  UPDATE catalog_recommendation_snapshots
  SET cards = json_set(cards, '$.' || NEW.id, json((SELECT card FROM catalog_recommendation_cards WHERE id = NEW.id))),
      related = NULL, revision = revision + 1
  WHERE id = CASE NEW.category WHEN 'hair' THEN 1 WHEN 'pose' THEN 2 END AND NEW.deprecated = 0;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_recommendations_delete AFTER DELETE ON catalog_items
WHEN OLD.deprecated = 0 AND OLD.category IN ('hair', 'pose')
BEGIN
  UPDATE catalog_recommendation_snapshots
  SET cards = json_remove(cards, '$.' || OLD.id), related = NULL, revision = revision + 1
  WHERE id = CASE OLD.category WHEN 'hair' THEN 1 ELSE 2 END;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_recommendations_update AFTER UPDATE ON catalog_items
WHEN (OLD.id <> NEW.id OR OLD.category <> NEW.category OR OLD.deprecated <> NEW.deprecated
  OR OLD.gender <> NEW.gender OR OLD.tags <> NEW.tags OR OLD.name <> NEW.name
  OR OLD.thumb <> NEW.thumb OR OLD.thumb_aspect_ratio IS NOT NEW.thumb_aspect_ratio)
  AND ((OLD.deprecated = 0 AND OLD.category IN ('hair','pose'))
    OR (NEW.deprecated = 0 AND NEW.category IN ('hair','pose')))
BEGIN
  UPDATE catalog_recommendation_snapshots
  SET cards = json_remove(cards, '$.' || OLD.id), related = NULL, revision = revision + 1
  WHERE id = CASE OLD.category WHEN 'hair' THEN 1 WHEN 'pose' THEN 2 END
    AND OLD.deprecated = 0 AND (NEW.deprecated = 1 OR OLD.category <> NEW.category OR OLD.id <> NEW.id);

  -- 仅变更展示字段时保留排名。
  UPDATE catalog_recommendation_snapshots
  SET cards = json_set(cards, '$.' || NEW.id, json((SELECT card FROM catalog_recommendation_cards WHERE id = NEW.id))),
      related = CASE WHEN OLD.id = NEW.id AND OLD.category = NEW.category AND OLD.deprecated = 0
        AND OLD.gender = NEW.gender AND OLD.tags = NEW.tags THEN related END,
      revision = revision + 1
  WHERE id = CASE NEW.category WHEN 'hair' THEN 1 WHEN 'pose' THEN 2 END AND NEW.deprecated = 0;
END;
