-- Run after product-pages.sql. Does not publish or rewrite any product.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.site_settings',ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path',quote_ident(ns),true);
    IF to_regtype(format('%I.enum_site_settings_home_style',ns)) IS NULL THEN
      CREATE TYPE enum_site_settings_home_style AS ENUM ('classic','tiles');
    END IF;
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS home_style enum_site_settings_home_style DEFAULT 'classic' NOT NULL;
    ALTER TABLE site_settings_products ADD COLUMN IF NOT EXISTS publish_at timestamp(3) with time zone;
    ALTER TABLE site_settings_products ADD COLUMN IF NOT EXISTS previous_release jsonb;
  END LOOP;
END $$;
