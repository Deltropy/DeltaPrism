-- Additive, safe to reapply. Operates only on initialized DeltaPrism schemas.
DO $$
DECLARE ns text;
BEGIN
  FOREACH ns IN ARRAY ARRAY['public','prism'] LOOP
    IF to_regclass(format('%I.subscribers', ns)) IS NULL THEN CONTINUE; END IF;
    PERFORM set_config('search_path', quote_ident(ns), true);
    CREATE TABLE IF NOT EXISTS newsletter_attempts (
      id serial PRIMARY KEY,
      issue_id numeric NOT NULL,
      subscriber_id numeric NOT NULL,
      attempt_key character varying NOT NULL,
      state character varying NOT NULL,
      detail character varying,
      message_id character varying,
      operator_id numeric NOT NULL,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE IF NOT EXISTS newsletter_issues (
      id serial PRIMARY KEY,
      subject character varying NOT NULL,
      audience character varying NOT NULL,
      snapshot jsonb NOT NULL,
      created_by numeric NOT NULL,
      request_key character varying NOT NULL,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subscriber_groups (
      id serial PRIMARY KEY,
      name character varying NOT NULL,
      subscriber_ids jsonb NOT NULL,
      updated_at timestamp(3) with time zone DEFAULT now() NOT NULL,
      created_at timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS newsletter_attempts_attempt_key_idx ON newsletter_attempts USING btree (attempt_key);
    CREATE INDEX IF NOT EXISTS newsletter_attempts_created_at_idx ON newsletter_attempts USING btree (created_at);
    CREATE INDEX IF NOT EXISTS newsletter_attempts_issue_id_idx ON newsletter_attempts USING btree (issue_id);
    CREATE INDEX IF NOT EXISTS newsletter_attempts_updated_at_idx ON newsletter_attempts USING btree (updated_at);
    CREATE INDEX IF NOT EXISTS newsletter_issues_created_at_idx ON newsletter_issues USING btree (created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS newsletter_issues_request_key_idx ON newsletter_issues USING btree (request_key);
    CREATE INDEX IF NOT EXISTS newsletter_issues_updated_at_idx ON newsletter_issues USING btree (updated_at);
    CREATE INDEX IF NOT EXISTS subscriber_groups_created_at_idx ON subscriber_groups USING btree (created_at);
    CREATE UNIQUE INDEX IF NOT EXISTS subscriber_groups_name_idx ON subscriber_groups USING btree (name);
    CREATE INDEX IF NOT EXISTS subscriber_groups_updated_at_idx ON subscriber_groups USING btree (updated_at);
  END LOOP;
END $$;
