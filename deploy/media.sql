-- Additive, safe to reapply. Operates only on initialized DeltaPrism schemas.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.media', ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path', quote_ident(ns), true);
    ALTER TABLE media ADD COLUMN IF NOT EXISTS directory varchar,
      ADD COLUMN IF NOT EXISTS prefix varchar DEFAULT '',
      ADD COLUMN IF NOT EXISTS _objectkey varchar;
    CREATE INDEX IF NOT EXISTS media_directory_idx ON media(directory);
    ALTER TABLE media ADD COLUMN IF NOT EXISTS sizes_webp_url varchar,
      ADD COLUMN IF NOT EXISTS sizes_webp_width numeric,
      ADD COLUMN IF NOT EXISTS sizes_webp_height numeric,
      ADD COLUMN IF NOT EXISTS sizes_webp_mime_type varchar,
      ADD COLUMN IF NOT EXISTS sizes_webp_filesize numeric,
      ADD COLUMN IF NOT EXISTS sizes_webp_filename varchar;
    CREATE INDEX IF NOT EXISTS media_sizes_webp_sizes_webp_filename_idx ON media(sizes_webp_filename);
    ALTER TABLE media ADD COLUMN IF NOT EXISTS sizes_avif_url varchar,
      ADD COLUMN IF NOT EXISTS sizes_avif_width numeric,
      ADD COLUMN IF NOT EXISTS sizes_avif_height numeric,
      ADD COLUMN IF NOT EXISTS sizes_avif_mime_type varchar,
      ADD COLUMN IF NOT EXISTS sizes_avif_filesize numeric,
      ADD COLUMN IF NOT EXISTS sizes_avif_filename varchar;
    CREATE INDEX IF NOT EXISTS media_sizes_avif_sizes_avif_filename_idx ON media(sizes_avif_filename);
  END LOOP;
END $$;
