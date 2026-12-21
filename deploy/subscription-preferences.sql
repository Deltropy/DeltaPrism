-- Existing readers keep all topics and unrestricted delivery.
DO $$
DECLARE
  target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['public', 'prism'] LOOP
    IF to_regclass(format('%I.subscribers', target)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %I.subscribers
        ADD COLUMN IF NOT EXISTS receive_product boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS receive_organization boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS receive_science boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS receive_research boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS receive_publication boolean DEFAULT true,
        ADD COLUMN IF NOT EXISTS featured_only boolean DEFAULT false', target);
    END IF;
  END LOOP;
END $$;
