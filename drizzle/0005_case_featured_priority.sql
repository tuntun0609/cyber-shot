ALTER TABLE `catalog_cases` ADD `featured_priority` integer DEFAULT 0 NOT NULL
  CONSTRAINT `catalog_cases_featured_priority_check`
  CHECK (typeof(`featured_priority`) = 'integer' AND `featured_priority` BETWEEN 0 AND 9007199254740991);