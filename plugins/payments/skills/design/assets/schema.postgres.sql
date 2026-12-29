-- Payment core for PostgreSQL 14+. A starting point: adapt names, add tenant_id where needed.
-- The constraints and triggers are the important part. Port them if you change database.

CREATE TABLE idempotency_key (
  scope         text        NOT NULL,              -- caller + operation, e.g. 'user:7:create-payment'
  key           text        NOT NULL,
  request_hash  text        NOT NULL,              -- same key + different request = reject
  status        text        NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'DONE')),
  response_code int,
  response_body jsonb,
  payment_id    uuid,                              -- lets a retry find and resume the same payment
  locked_at     timestamptz NOT NULL DEFAULT now(), -- older than your request timeout = owner died, take over
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, key)
);

CREATE TABLE payment (
  id                   uuid        PRIMARY KEY,
  order_id             text        NOT NULL,
  amount_minor         bigint      NOT NULL CHECK (amount_minor > 0),
  currency             char(3)     NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status               text        NOT NULL DEFAULT 'CREATED'
    CHECK (status IN ('CREATED', 'PENDING', 'AUTHORIZED', 'CAPTURED', 'VOIDED', 'EXPIRED')),
  -- Sum over attempts, kept by trigger. May exceed amount_minor: that is a double charge, and it must be recorded.
  captured_total_minor bigint      NOT NULL DEFAULT 0 CHECK (captured_total_minor >= 0),
  needs_review         boolean     NOT NULL DEFAULT false,
  -- true = no longer blocks another payment for the order. Set by trigger when late money arrives beside a newer
  -- payment, or by you after a full refund if the order may be paid again.
  released             boolean     NOT NULL DEFAULT false,
  expires_at           timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'CAPTURED') = (captured_total_minor > 0))
);
CREATE UNIQUE INDEX payment_one_live_per_order ON payment (order_id)
  WHERE status IN ('CREATED', 'PENDING', 'AUTHORIZED', 'CAPTURED') AND NOT released;

CREATE TABLE payment_transition (from_status text, to_status text, PRIMARY KEY (from_status, to_status));
INSERT INTO payment_transition VALUES
  ('CREATED', 'PENDING'), ('CREATED', 'EXPIRED'),
  ('PENDING', 'AUTHORIZED'), ('PENDING', 'CAPTURED'), ('PENDING', 'EXPIRED'),
  ('AUTHORIZED', 'CAPTURED'), ('AUTHORIZED', 'VOIDED'), ('AUTHORIZED', 'EXPIRED'),
  -- The provider says money moved after we gave up. Always accepted, always flagged.
  ('EXPIRED', 'AUTHORIZED'), ('EXPIRED', 'CAPTURED'), ('VOIDED', 'AUTHORIZED'), ('VOIDED', 'CAPTURED');

CREATE FUNCTION payment_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.amount_minor <> OLD.amount_minor OR NEW.currency <> OLD.currency OR NEW.order_id <> OLD.order_id THEN
    RAISE EXCEPTION 'payment % amount, currency and order are immutable', OLD.id;
  END IF;
  IF NEW.status <> OLD.status THEN
    IF NOT EXISTS (SELECT 1 FROM payment_transition WHERE from_status = OLD.status AND to_status = NEW.status) THEN
      RAISE EXCEPTION 'illegal payment transition % -> %', OLD.status, NEW.status;
    END IF;
    IF OLD.status IN ('EXPIRED', 'VOIDED') THEN
      NEW.needs_review := true;
      IF EXISTS (SELECT 1 FROM payment WHERE order_id = OLD.order_id AND id <> OLD.id AND NOT released
                 AND status IN ('CREATED', 'PENDING', 'AUTHORIZED', 'CAPTURED')) THEN
        NEW.released := true;
      END IF;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER payment_guard BEFORE UPDATE ON payment FOR EACH ROW EXECUTE FUNCTION payment_guard();

-- Money belongs to an attempt. Record a capture by updating the attempt; the payment follows by trigger.
CREATE TABLE payment_attempt (
  id                    uuid        PRIMARY KEY,    -- also sent to the provider as reference and idempotency key
  payment_id            uuid        NOT NULL REFERENCES payment (id),
  provider              text        NOT NULL,
  provider_reference    text,
  status                text        NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'UNKNOWN', 'AUTHORIZED', 'SUCCEEDED', 'FAILED', 'VOIDED')),
  captured_minor        bigint      NOT NULL DEFAULT 0 CHECK (captured_minor >= 0),
  refund_reserved_minor bigint      NOT NULL DEFAULT 0 CHECK (refund_reserved_minor BETWEEN 0 AND captured_minor),
  disputed_minor        bigint      NOT NULL DEFAULT 0 CHECK (disputed_minor >= 0),
  failure_code          text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'SUCCEEDED') = (captured_minor > 0)),
  UNIQUE (provider, provider_reference)
);
CREATE INDEX payment_attempt_payment ON payment_attempt (payment_id);
CREATE INDEX payment_attempt_open ON payment_attempt (created_at) WHERE status IN ('PENDING', 'UNKNOWN');

CREATE FUNCTION attempt_before() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'PENDING' THEN RAISE EXCEPTION 'a new attempt starts as PENDING'; END IF;
    -- Updating the payment row serialises concurrent attempts.
    UPDATE payment SET status = 'PENDING' WHERE id = NEW.payment_id AND status IN ('CREATED', 'PENDING');
    IF NOT FOUND THEN RAISE EXCEPTION 'payment % does not accept a new attempt', NEW.payment_id; END IF;
    IF EXISTS (SELECT 1 FROM payment_attempt WHERE payment_id = NEW.payment_id
               AND status IN ('PENDING', 'UNKNOWN', 'AUTHORIZED', 'SUCCEEDED')) THEN
      RAISE EXCEPTION 'payment % has an attempt that may still succeed: close it at the provider first', NEW.payment_id;
    END IF;
  ELSE
    IF NEW.payment_id <> OLD.payment_id THEN RAISE EXCEPTION 'attempt % belongs to its payment', OLD.id; END IF;
    IF NEW.captured_minor < OLD.captured_minor THEN RAISE EXCEPTION 'captured amount never decreases: record a refund'; END IF;
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER attempt_before BEFORE INSERT OR UPDATE ON payment_attempt FOR EACH ROW EXECUTE FUNCTION attempt_before();

CREATE FUNCTION attempt_after() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE delta bigint := NEW.captured_minor - OLD.captured_minor;
BEGIN
  IF delta > 0 THEN
    UPDATE payment SET
      status = 'CAPTURED',
      captured_total_minor = captured_total_minor + delta,
      needs_review = needs_review
        OR captured_total_minor + delta > amount_minor                                            -- overpaid
        OR captured_total_minor > OLD.captured_minor                                              -- second attempt also charged
    WHERE id = NEW.payment_id;
  ELSIF NEW.status = 'AUTHORIZED' AND OLD.status <> 'AUTHORIZED' THEN
    UPDATE payment SET
      status = CASE WHEN status = 'CAPTURED' THEN status ELSE 'AUTHORIZED' END,
      needs_review = needs_review OR status IN ('CAPTURED', 'AUTHORIZED')                         -- extra hold: void it
    WHERE id = NEW.payment_id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER attempt_after AFTER UPDATE ON payment_attempt FOR EACH ROW EXECUTE FUNCTION attempt_after();

CREATE TABLE webhook_event (
  provider     text        NOT NULL,
  event_key    text        NOT NULL,               -- provider event ID, or a key built from ID + state
  payload      jsonb       NOT NULL,               -- strip personal data you don't need
  received_at  timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  attempts     int         NOT NULL DEFAULT 0,
  last_error   text,
  PRIMARY KEY (provider, event_key)
);
CREATE INDEX webhook_event_todo ON webhook_event (received_at) WHERE processed_at IS NULL;

CREATE TABLE refund (
  id                 uuid        PRIMARY KEY,
  attempt_id         uuid        NOT NULL REFERENCES payment_attempt (id),   -- which charge is being returned
  amount_minor       bigint      NOT NULL CHECK (amount_minor > 0),          -- in the payment's currency
  status             text        NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED')),
  provider_reference text,
  reason             text        NOT NULL,
  requested_by       text        NOT NULL,
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refund_attempt ON refund (attempt_id);

-- Reserving with one conditional UPDATE is safe at every isolation level. A sum() over refunds is not.
CREATE FUNCTION refund_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE delta bigint := CASE WHEN NEW.status = 'FAILED' THEN 0 ELSE NEW.amount_minor END;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.attempt_id <> OLD.attempt_id OR NEW.amount_minor <> OLD.amount_minor THEN
      RAISE EXCEPTION 'refund % attempt and amount are immutable', OLD.id;
    END IF;
    delta := delta - CASE WHEN OLD.status = 'FAILED' THEN 0 ELSE OLD.amount_minor END;
  END IF;
  IF delta > 0 THEN
    UPDATE payment_attempt SET refund_reserved_minor = refund_reserved_minor + delta
      WHERE id = NEW.attempt_id AND captured_minor - refund_reserved_minor - disputed_minor >= delta;
    IF NOT FOUND THEN RAISE EXCEPTION 'refund exceeds what is left of attempt % after refunds and disputes', NEW.attempt_id; END IF;
  ELSIF delta < 0 THEN
    UPDATE payment_attempt SET refund_reserved_minor = refund_reserved_minor + delta WHERE id = NEW.attempt_id;
  END IF;
  RETURN NEW;
END $$;
-- AFTER, not BEFORE: a row skipped by ON CONFLICT must not reserve money.
CREATE TRIGGER refund_guard AFTER INSERT OR UPDATE ON refund FOR EACH ROW EXECUTE FUNCTION refund_guard();

-- Never blocked: the bank has already decided. An open or lost dispute stops further refunds of the same money.
CREATE TABLE dispute (
  id                 uuid        PRIMARY KEY,
  attempt_id         uuid        NOT NULL REFERENCES payment_attempt (id),
  provider_reference text        NOT NULL UNIQUE,
  amount_minor       bigint      NOT NULL CHECK (amount_minor > 0),
  status             text        NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'WON', 'LOST')),
  respond_by         timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX dispute_attempt ON dispute (attempt_id);

CREATE FUNCTION dispute_track() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE delta bigint := CASE WHEN NEW.status = 'WON' THEN 0 ELSE NEW.amount_minor END;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.attempt_id <> OLD.attempt_id THEN RAISE EXCEPTION 'dispute % belongs to its attempt', OLD.id; END IF;
    delta := delta - CASE WHEN OLD.status = 'WON' THEN 0 ELSE OLD.amount_minor END;
  END IF;
  UPDATE payment_attempt SET disputed_minor = disputed_minor + delta WHERE id = NEW.attempt_id;
  RETURN NEW;
END $$;
CREATE TRIGGER dispute_track AFTER INSERT OR UPDATE ON dispute FOR EACH ROW EXECUTE FUNCTION dispute_track();

-- Refund, dispute and attempt rows are history: no deletes.
CREATE FUNCTION no_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION '% rows are never deleted', TG_TABLE_NAME; END $$;
CREATE TRIGGER refund_no_delete  BEFORE DELETE ON refund          FOR EACH STATEMENT EXECUTE FUNCTION no_delete();
CREATE TRIGGER dispute_no_delete BEFORE DELETE ON dispute         FOR EACH STATEMENT EXECUTE FUNCTION no_delete();
CREATE TRIGGER attempt_no_delete BEFORE DELETE ON payment_attempt FOR EACH STATEMENT EXECUTE FUNCTION no_delete();

CREATE TABLE ledger_account (
  id       bigint  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code     text    NOT NULL,
  type     text    NOT NULL CHECK (type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
  currency char(3) NOT NULL,
  UNIQUE (code, currency),
  UNIQUE (id, currency)
);

CREATE TABLE ledger_transaction (
  id          uuid        PRIMARY KEY,
  reference   text        NOT NULL UNIQUE,          -- 'capture:<provider capture id>' stops double posting
  description text        NOT NULL,
  reverses_id uuid        UNIQUE REFERENCES ledger_transaction (id),
  occurred_at timestamptz NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  created_xid xid8        NOT NULL DEFAULT pg_current_xact_id()
);

CREATE TABLE ledger_entry (
  id             bigint  GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  transaction_id uuid    NOT NULL REFERENCES ledger_transaction (id),
  account_id     bigint  NOT NULL,
  direction      char(1) NOT NULL CHECK (direction IN ('D', 'C')),
  amount_minor   bigint  NOT NULL CHECK (amount_minor > 0),
  currency       char(3) NOT NULL,
  FOREIGN KEY (account_id, currency) REFERENCES ledger_account (id, currency)
);
CREATE INDEX ledger_entry_transaction ON ledger_entry (transaction_id);
CREATE INDEX ledger_entry_account ON ledger_entry (account_id, id);

-- Once committed, a ledger transaction is closed: no entries can be added to it, even balanced ones.
CREATE FUNCTION ledger_entry_open() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM ledger_transaction WHERE id = NEW.transaction_id AND created_xid = pg_current_xact_id()) THEN
    RAISE EXCEPTION 'ledger transaction % is missing or already posted', NEW.transaction_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ledger_entry_open BEFORE INSERT ON ledger_entry FOR EACH ROW EXECUTE FUNCTION ledger_entry_open();

-- Checked at COMMIT, so entries may be inserted one by one.
CREATE FUNCTION ledger_check_balanced() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE tx uuid;
BEGIN
  IF TG_TABLE_NAME = 'ledger_transaction' THEN tx := NEW.id; ELSE tx := NEW.transaction_id; END IF;
  IF NOT EXISTS (SELECT 1 FROM ledger_entry WHERE transaction_id = tx) THEN
    RAISE EXCEPTION 'ledger transaction % has no entries', tx;
  END IF;
  IF EXISTS (
    SELECT 1 FROM ledger_entry WHERE transaction_id = tx GROUP BY currency
    HAVING sum(CASE direction WHEN 'D' THEN amount_minor ELSE -amount_minor END) <> 0
  ) THEN
    RAISE EXCEPTION 'ledger transaction % is not balanced', tx;
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER ledger_transaction_balanced AFTER INSERT ON ledger_transaction
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ledger_check_balanced();
CREATE CONSTRAINT TRIGGER ledger_entry_balanced AFTER INSERT ON ledger_entry
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION ledger_check_balanced();

CREATE FUNCTION ledger_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION '% is append-only: post a reversing transaction', TG_TABLE_NAME; END $$;
CREATE TRIGGER ledger_transaction_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON ledger_transaction
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();
CREATE TRIGGER ledger_entry_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON ledger_entry
  FOR EACH STATEMENT EXECUTE FUNCTION ledger_append_only();
-- A table owner can still disable triggers: run the application as a role that owns nothing.

CREATE VIEW ledger_balance AS
SELECT a.id AS account_id, a.code, a.currency,
       coalesce(sum(CASE WHEN (e.direction = 'D') = (a.type IN ('ASSET', 'EXPENSE'))
                         THEN e.amount_minor ELSE -e.amount_minor END), 0) AS balance_minor
FROM ledger_account a LEFT JOIN ledger_entry e ON e.account_id = a.id
GROUP BY a.id;

CREATE TABLE outbox (
  id           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic        text        NOT NULL,
  message_key  text        NOT NULL,
  payload      jsonb       NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
CREATE INDEX outbox_todo ON outbox (id) WHERE published_at IS NULL;
