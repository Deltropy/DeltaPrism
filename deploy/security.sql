-- Additive, safe to reapply. Operates only on initialized DeltaPrism schemas.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.users', ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path', quote_ident(ns), true);
    CREATE TABLE IF NOT EXISTS account_factors (
      id serial PRIMARY KEY,
      owner numeric NOT NULL,
      secret_box character varying,
      pending_box character varying,
      pending_until timestamp(3) with time zone,
      last_step numeric,
      recovery jsonb,
      attempts numeric,
      window_start timestamp(3) with time zone,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit_events (
      id serial PRIMARY KEY,
      actor numeric,
      action character varying NOT NULL,
      target character varying,
      outcome character varying NOT NULL,
      token_id numeric,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE IF NOT EXISTS personal_tokens (
      id serial PRIMARY KEY,
      owner numeric NOT NULL,
      label character varying NOT NULL,
      digest character varying NOT NULL,
      suffix character varying NOT NULL,
      scope character varying NOT NULL,
      expires_at timestamp(3) with time zone NOT NULL,
      last_used timestamp(3) with time zone,
      revoked_at timestamp(3) with time zone,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX IF NOT EXISTS account_factors_created_at_idx ON account_factors USING btree (created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS account_factors_owner_idx ON account_factors USING btree (owner);
    CREATE INDEX IF NOT EXISTS account_factors_updated_at_idx ON account_factors USING btree (updated_at);
    CREATE INDEX IF NOT EXISTS audit_events_action_idx ON audit_events USING btree (action);
    CREATE INDEX IF NOT EXISTS audit_events_actor_idx ON audit_events USING btree (actor);
    CREATE INDEX IF NOT EXISTS audit_events_created_at_idx ON audit_events USING btree (created_at);
    CREATE INDEX IF NOT EXISTS audit_events_updated_at_idx ON audit_events USING btree (updated_at);
    CREATE INDEX IF NOT EXISTS personal_tokens_created_at_idx ON personal_tokens USING btree (created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS personal_tokens_digest_idx ON personal_tokens USING btree (digest);
    CREATE INDEX IF NOT EXISTS personal_tokens_owner_idx ON personal_tokens USING btree (owner);
    CREATE INDEX IF NOT EXISTS personal_tokens_updated_at_idx ON personal_tokens USING btree (updated_at);
  END LOOP;
END $$;
