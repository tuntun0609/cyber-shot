CREATE TABLE `catalog_case_items` (
	`case_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	PRIMARY KEY(`item_id`, `case_id`),
	FOREIGN KEY (`case_id`) REFERENCES `catalog_cases`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `catalog_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `catalog_case_items_case_idx` ON `catalog_case_items` (`case_id`);--> statement-breakpoint
CREATE TABLE `catalog_cases` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`image` text NOT NULL,
	`prompt` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_cases_image_unique` ON `catalog_cases` (`image`);