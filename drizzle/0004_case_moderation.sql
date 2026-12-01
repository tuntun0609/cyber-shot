ALTER TABLE `catalog_cases` ADD `status` text DEFAULT 'pending' NOT NULL
  CONSTRAINT `catalog_cases_status_check` CHECK (`status` IN ('pending','approved','rejected'));
--> statement-breakpoint
ALTER TABLE `catalog_cases` ADD `reviewed_by` text;
--> statement-breakpoint
ALTER TABLE `catalog_cases` ADD `reviewed_at` integer;
--> statement-breakpoint
-- All existing cases came from the admin flow. Their review actor and time were not recorded.
UPDATE `catalog_cases` SET `status` = 'approved';