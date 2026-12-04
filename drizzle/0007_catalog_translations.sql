CREATE TABLE `catalog_tags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`zh` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_tags_zh_unique` ON `catalog_tags` (`zh`);--> statement-breakpoint
CREATE TABLE `catalog_item_tags` (
	`item_id` integer NOT NULL,
	`tag_id` integer NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`item_id`, `tag_id`),
	FOREIGN KEY (`item_id`) REFERENCES `catalog_items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `catalog_tags`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `catalog_item_translations` (
	`item_id` integer NOT NULL,
	`locale` text NOT NULL,
	`name` text NOT NULL,
	PRIMARY KEY(`item_id`, `locale`),
	FOREIGN KEY (`item_id`) REFERENCES `catalog_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `catalog_tag_translations` (
	`tag_id` integer NOT NULL,
	`locale` text NOT NULL,
	`label` text NOT NULL,
	PRIMARY KEY(`tag_id`, `locale`),
	FOREIGN KEY (`tag_id`) REFERENCES `catalog_tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT OR IGNORE INTO catalog_tags (zh)
SELECT DISTINCT j.value FROM catalog_items i, json_each(i.tags) j WHERE j.type = 'text' AND j.value <> '';
--> statement-breakpoint
INSERT OR IGNORE INTO catalog_item_tags (item_id, tag_id, position)
SELECT i.id, t.id, j.key FROM catalog_items i, json_each(i.tags) j JOIN catalog_tags t ON t.zh = j.value ORDER BY j.key;
--> statement-breakpoint
CREATE TRIGGER catalog_tags_after_insert AFTER INSERT ON catalog_items BEGIN
  INSERT OR IGNORE INTO catalog_tags (zh) SELECT value FROM json_each(NEW.tags) WHERE type = 'text' AND value <> '';
  INSERT OR IGNORE INTO catalog_item_tags (item_id, tag_id, position)
    SELECT NEW.id, t.id, j.key FROM json_each(NEW.tags) j JOIN catalog_tags t ON t.zh = j.value ORDER BY j.key;
END;
--> statement-breakpoint
CREATE TRIGGER catalog_tags_after_update AFTER UPDATE OF tags ON catalog_items WHEN OLD.tags <> NEW.tags BEGIN
  INSERT OR IGNORE INTO catalog_tags (zh) SELECT value FROM json_each(NEW.tags) WHERE type = 'text' AND value <> '';
  DELETE FROM catalog_item_tags WHERE item_id = NEW.id;
  INSERT OR IGNORE INTO catalog_item_tags (item_id, tag_id, position)
    SELECT NEW.id, t.id, j.key FROM json_each(NEW.tags) j JOIN catalog_tags t ON t.zh = j.value ORDER BY j.key;
END;
