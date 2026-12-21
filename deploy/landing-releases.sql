DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.site_settings',ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path',quote_ident(ns),true);
    CREATE TABLE IF NOT EXISTS landing_releases (
      id serial PRIMARY KEY, release_key varchar NOT NULL, slug varchar NOT NULL,
      product_id varchar NOT NULL, version varchar NOT NULL, source varchar, digest varchar NOT NULL,
      script varchar, css varchar, external_url varchar, publish_at timestamptz(3), retired boolean DEFAULT false,
      updated_at timestamptz(3) DEFAULT now() NOT NULL, created_at timestamptz(3) DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS landing_releases_release_key_idx ON landing_releases(release_key);
    CREATE INDEX IF NOT EXISTS landing_releases_slug_idx ON landing_releases(slug);
    CREATE INDEX IF NOT EXISTS landing_releases_publish_at_idx ON landing_releases(publish_at);
    CREATE INDEX IF NOT EXISTS landing_releases_created_at_idx ON landing_releases(created_at);
    CREATE INDEX IF NOT EXISTS landing_releases_updated_at_idx ON landing_releases(updated_at);
  END LOOP;
END $$;
