-- Additive, safe to reapply. Operates only on initialized DeltaPrism schemas.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.webhooks', ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path', quote_ident(ns), true);
    CREATE TABLE IF NOT EXISTS webhook_deliveries (
      id serial PRIMARY KEY, hook_id numeric NOT NULL, hook_name varchar NOT NULL,
      channel varchar NOT NULL, target_digest varchar NOT NULL, event varchar NOT NULL,
      snapshot jsonb NOT NULL, state varchar NOT NULL, http_status numeric, elapsed_ms numeric,
      response_text varchar, failure varchar, retry_of numeric,
      updated_at timestamptz(3) DEFAULT now() NOT NULL,
      created_at timestamptz(3) DEFAULT now() NOT NULL
    );
    CREATE INDEX IF NOT EXISTS webhook_deliveries_event_idx ON webhook_deliveries(event);
    CREATE INDEX IF NOT EXISTS webhook_deliveries_state_idx ON webhook_deliveries(state);
    CREATE UNIQUE INDEX IF NOT EXISTS webhook_deliveries_retry_of_idx ON webhook_deliveries(retry_of);
    CREATE INDEX IF NOT EXISTS webhook_deliveries_created_at_idx ON webhook_deliveries(created_at);
    CREATE INDEX IF NOT EXISTS webhook_deliveries_updated_at_idx ON webhook_deliveries(updated_at);
  END LOOP;
END $$;
