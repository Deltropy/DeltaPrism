-- Additive upgrade. Existing sites read their current product list until the first catalog save.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.site_settings',ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path',quote_ident(ns),true);
    ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS catalog_ready boolean DEFAULT false;
    IF to_regtype(format('%I.enum_site_settings_products_scenes_kind',ns)) IS NULL THEN
      CREATE TYPE enum_site_settings_products_scenes_kind AS ENUM
        ('hero','text','story','radar','research','evidence','setup','native');
    END IF;
    CREATE TABLE IF NOT EXISTS site_settings_products (
      _order integer NOT NULL, _parent_id integer NOT NULL REFERENCES site_settings(id) ON DELETE CASCADE,
      id varchar PRIMARY KEY, name varchar NOT NULL, slug varchar NOT NULL,
      live boolean DEFAULT false, listed boolean DEFAULT true,
      summary varchar, summary_zh varchar, action varchar, action_zh varchar, url varchar
    );
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=ns
      AND table_name='site_settings_products' AND column_name='is_new') THEN
      ALTER TABLE site_settings_products ADD COLUMN is_new boolean DEFAULT false;
      IF ns='public' THEN
        UPDATE site_settings_products SET is_new=true WHERE slug='argus';
      END IF;
    END IF;
    CREATE TABLE IF NOT EXISTS site_settings_products_scenes (
      _order integer NOT NULL, _parent_id varchar NOT NULL REFERENCES site_settings_products(id) ON DELETE CASCADE,
      id varchar PRIMARY KEY, kind enum_site_settings_products_scenes_kind DEFAULT 'hero' NOT NULL,
      heading varchar, heading_zh varchar, body varchar, body_zh varchar, image varchar, label varchar, label_zh varchar, href varchar
    );
    CREATE INDEX IF NOT EXISTS site_settings_products_order_idx ON site_settings_products (_order);
    CREATE INDEX IF NOT EXISTS site_settings_products_parent_id_idx ON site_settings_products (_parent_id);
    CREATE INDEX IF NOT EXISTS site_settings_products_scenes_order_idx ON site_settings_products_scenes (_order);
    CREATE INDEX IF NOT EXISTS site_settings_products_scenes_parent_id_idx ON site_settings_products_scenes (_parent_id);
  END LOOP;
END $$;
