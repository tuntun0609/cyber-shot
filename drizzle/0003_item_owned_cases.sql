CREATE TABLE `__new_catalog_cases` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL REFERENCES `catalog_items`(`id`) ON DELETE cascade,
	`author_id` text,
	`image` text NOT NULL,
	`prompt` text
);
--> statement-breakpoint
-- Keep the old ID for the lowest linked item. A missing owner fails the
-- NOT NULL constraint instead of silently dropping an unlinked case.
INSERT INTO `__new_catalog_cases` (`id`, `item_id`, `image`, `prompt`)
SELECT c.id, (SELECT MIN(item_id) FROM catalog_case_items WHERE case_id = c.id), c.image, c.prompt
FROM catalog_cases c;
--> statement-breakpoint
-- Each additional owner gets its own copy; the old schema recorded no author.
INSERT INTO `__new_catalog_cases` (`item_id`, `image`, `prompt`)
SELECT link.item_id, c.image, c.prompt
FROM catalog_case_items link
JOIN __new_catalog_cases c ON c.id = link.case_id
WHERE link.item_id <> c.item_id
ORDER BY c.id, link.item_id;
--> statement-breakpoint
DROP TABLE `catalog_case_items`;--> statement-breakpoint
DROP TABLE `catalog_cases`;--> statement-breakpoint
ALTER TABLE `__new_catalog_cases` RENAME TO `catalog_cases`;--> statement-breakpoint
CREATE INDEX `catalog_cases_item_idx` ON `catalog_cases` (`item_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_cases_image_item_unique` ON `catalog_cases` (`image`,`item_id`);