-- Acme Corp — schema sintético (NÃO é dado real)
CREATE TABLE IF NOT EXISTS customers (
  id            SERIAL PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  cpf           TEXT NOT NULL,
  phone         TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id                 SERIAL PRIMARY KEY,
  customer_id        INT NOT NULL REFERENCES customers(id),
  amount_cents       INT NOT NULL,
  shipping_address   TEXT,
  customer_email     TEXT,
  status             TEXT NOT NULL DEFAULT 'pending',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
