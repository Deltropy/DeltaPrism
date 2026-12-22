-- Additive idempotent upgrade for v0.2.0 editorial features:
-- 1. Moments collection (moments, moments_locales, moments_texts, moments_rels)
-- 2. Post series & password protection columns on posts and _posts_v
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.posts', ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path', quote_ident(ns), true);

    -- Posts series & password protection columns
    ALTER TABLE posts
      ADD COLUMN IF NOT EXISTS series varchar,
      ADD COLUMN IF NOT EXISTS series_order numeric,
      ADD COLUMN IF NOT EXISTS password_protected boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS password_hash varchar,
      ADD COLUMN IF NOT EXISTS password_hint varchar;

    IF to_regclass(format('%I._posts_v', ns)) IS NOT NULL THEN
      ALTER TABLE _posts_v
        ADD COLUMN IF NOT EXISTS version_series varchar,
        ADD COLUMN IF NOT EXISTS version_series_order numeric,
        ADD COLUMN IF NOT EXISTS version_password_protected boolean DEFAULT false,
        ADD COLUMN IF NOT EXISTS version_password_hash varchar,
        ADD COLUMN IF NOT EXISTS version_password_hint varchar;
    END IF;

    -- Moments collection tables
    CREATE TABLE IF NOT EXISTS moments (
      id serial PRIMARY KEY,
      author varchar,
      pinned boolean DEFAULT false,
      published boolean DEFAULT true,
      published_at timestamp(3) with time zone,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE IF NOT EXISTS moments_locales (
      content varchar NOT NULL,
      id serial PRIMARY KEY,
      _locale _locales NOT NULL,
      _parent_id integer NOT NULL REFERENCES moments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS moments_texts (
      id serial PRIMARY KEY,
      "order" integer NOT NULL,
      parent_id integer NOT NULL REFERENCES moments(id) ON DELETE CASCADE,
      path varchar NOT NULL,
      text varchar
    );

    CREATE TABLE IF NOT EXISTS moments_rels (
      id serial PRIMARY KEY,
      "order" integer,
      parent_id integer NOT NULL REFERENCES moments(id) ON DELETE CASCADE,
      path varchar NOT NULL,
      media_id integer REFERENCES media(id) ON DELETE CASCADE,
      members_id integer REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS moments_updated_at_idx ON moments (updated_at);
    CREATE INDEX IF NOT EXISTS moments_created_at_idx ON moments (created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS moments_locales_locale_parent_id_unique ON moments_locales (_locale, _parent_id);
    CREATE INDEX IF NOT EXISTS moments_texts_order_parent ON moments_texts ("order", parent_id);
    CREATE INDEX IF NOT EXISTS moments_rels_order_idx ON moments_rels ("order");
    CREATE INDEX IF NOT EXISTS moments_rels_parent_idx ON moments_rels (parent_id);
    CREATE INDEX IF NOT EXISTS moments_rels_path_idx ON moments_rels (path);
    CREATE INDEX IF NOT EXISTS moments_rels_media_id_idx ON moments_rels (media_id);
    CREATE INDEX IF NOT EXISTS moments_rels_members_id_idx ON moments_rels (members_id);
  END LOOP;
END $$;
