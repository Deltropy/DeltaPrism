-- Existing menu entries only. Retain search parameters, anchors and historical revisions.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.site_settings',ns)) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('ALTER TABLE %I.site_settings ADD COLUMN IF NOT EXISTS appearance jsonb',ns);
    IF to_regclass(format('%I.site_settings_links',ns)) IS NOT NULL THEN
      EXECUTE format($query$
        UPDATE %I.site_settings_links
        SET href=regexp_replace(href,'^/admin(/login)?/?(?=[?#]|$)','/console\1')
        WHERE href ~ '^/admin(/login)?/?([?#]|$)'
      $query$,ns);
    END IF;
  END LOOP;
END $$;
