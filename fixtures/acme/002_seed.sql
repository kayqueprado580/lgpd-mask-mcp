-- Dados 100% fictícios — apenas para demo de máscara
INSERT INTO customers (full_name, email, cpf, phone, notes) VALUES
  ('Ana Souza', 'ana.souza@example.com', '529.982.247-25', '11999990001', 'Cliente VIP fictício'),
  ('Bruno Lima', 'bruno.lima@example.com', '390.533.447-05', '11999990002', NULL),
  ('Carla Mendes', 'carla.m@example.org', '153.509.460-56', '21988887777', 'Prefere contato por email'),
  ('Diego Alves', 'diego.alves@acme.test', '111.444.777-35', '31977776666', 'CPF de exemplo (não validar em prod)'),
  ('Elena Costa', 'elena.costa@example.net', '886.215.779-34', '41966665555', NULL);

INSERT INTO orders (customer_id, amount_cents, shipping_address, customer_email, status) VALUES
  (1, 19990, 'Rua das Flores, 100 — São Paulo/SP', 'ana.souza@example.com', 'paid'),
  (1, 4500, 'Rua das Flores, 100 — São Paulo/SP', 'ana.souza@example.com', 'shipped'),
  (2, 89900, 'Av. Brasil, 500 — Campinas/SP', 'bruno.lima@example.com', 'pending'),
  (3, 12000, 'Rua A, 10 — Rio de Janeiro/RJ', 'carla.m@example.org', 'paid'),
  (5, 33000, 'Rua B, 20 — Curitiba/PR', 'elena.costa@example.net', 'cancelled');
