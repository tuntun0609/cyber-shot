-- Keep local development paths rooted at / and change only the first path segment.
UPDATE catalog_items SET
  image = CASE
    WHEN image GLOB 'cyber-shot/*' THEN 'portraitbase' || substr(image, length('cyber-shot') + 1)
    WHEN image GLOB '/cyber-shot/*' THEN '/portraitbase' || substr(image, length('/cyber-shot') + 1)
    ELSE image END,
  thumb = CASE
    WHEN thumb GLOB 'cyber-shot/*' THEN 'portraitbase' || substr(thumb, length('cyber-shot') + 1)
    WHEN thumb GLOB '/cyber-shot/*' THEN '/portraitbase' || substr(thumb, length('/cyber-shot') + 1)
    ELSE thumb END,
  skeleton = CASE
    WHEN skeleton GLOB 'cyber-shot/*' THEN 'portraitbase' || substr(skeleton, length('cyber-shot') + 1)
    WHEN skeleton GLOB '/cyber-shot/*' THEN '/portraitbase' || substr(skeleton, length('/cyber-shot') + 1)
    ELSE skeleton END
WHERE image GLOB 'cyber-shot/*' OR image GLOB '/cyber-shot/*'
   OR thumb GLOB 'cyber-shot/*' OR thumb GLOB '/cyber-shot/*'
   OR skeleton GLOB 'cyber-shot/*' OR skeleton GLOB '/cyber-shot/*';
--> statement-breakpoint
UPDATE catalog_cases SET image = CASE
  WHEN image GLOB 'cyber-shot/*' THEN 'portraitbase' || substr(image, length('cyber-shot') + 1)
  ELSE '/portraitbase' || substr(image, length('/cyber-shot') + 1) END
WHERE image GLOB 'cyber-shot/*' OR image GLOB '/cyber-shot/*';
