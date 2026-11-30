-- Chay TRONG pgAdmin, database dbms_sales_btl. Chay 1 lan, roi chay lai khi can reset.
-- Tach test lab ra khoi 6 bang goc. KHONG xoa bang goc.
CREATE SCHEMA IF NOT EXISTS btl_lab;
CREATE TABLE IF NOT EXISTS btl_lab.items (
  id TEXT PRIMARY KEY,
  qty INTEGER NOT NULL CHECK (qty >= 0),
  label TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS btl_lab.customer_refs (
  ref_id TEXT PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES public.customers(customer_id)
);
CREATE TABLE IF NOT EXISTS btl_lab.documents (
  doc_id TEXT PRIMARY KEY,
  payload JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS btl_lab.tx_events (
  event_id TEXT PRIMARY KEY, note TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS btl_lab.recovery_demo (
  event_id TEXT PRIMARY KEY, value_text TEXT NOT NULL
);
INSERT INTO btl_lab.items(id,qty,label) VALUES
 ('A',100,'Hang thu nghiem A'),('B',100,'Hang thu nghiem B')
ON CONFLICT (id) DO UPDATE SET qty=EXCLUDED.qty,label=EXCLUDED.label;
DELETE FROM btl_lab.customer_refs WHERE ref_id LIKE 'BTL_%';
DELETE FROM btl_lab.documents WHERE doc_id LIKE 'BTL_%';
DELETE FROM btl_lab.tx_events WHERE event_id LIKE 'BTL_%';
INSERT INTO btl_lab.recovery_demo(event_id,value_text)
 VALUES ('BTL_RC01','BACKUP_BASELINE')
ON CONFLICT (event_id) DO UPDATE SET value_text=EXCLUDED.value_text;
SELECT * FROM btl_lab.items ORDER BY id;
-- IMPORTANT: DO NOT run this setup while CC05/TR06/etc transactions remain open.
