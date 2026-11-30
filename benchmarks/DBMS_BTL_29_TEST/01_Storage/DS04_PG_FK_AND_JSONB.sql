-- PostgreSQL enforces FK. MongoDB has no default cross-collection FK on lab references.
DO $$ BEGIN
 BEGIN
  INSERT INTO btl_lab.customer_refs(ref_id,customer_id) VALUES ('BTL_DS04_ORPHAN',-999);
  RAISE EXCEPTION 'Unexpected: invalid foreign key accepted';
 EXCEPTION WHEN foreign_key_violation THEN
  RAISE NOTICE 'EXPECTED: PostgreSQL rejected orphan customer_id';
 END;
END $$;
SELECT COUNT(*) AS orphan_count_expected_0 FROM btl_lab.customer_refs WHERE ref_id='BTL_DS04_ORPHAN';
-- PostgreSQL JSONB also stores flexible documents: do NOT claim only Mongo supports this.
INSERT INTO btl_lab.documents(doc_id,payload) VALUES
('BTL_DS04_1','{"category":"demo","size":"M"}'::jsonb),
('BTL_DS04_2','{"category":"demo","color":"blue","options":[1,2]}'::jsonb)
ON CONFLICT (doc_id) DO UPDATE SET payload=EXCLUDED.payload;
SELECT doc_id,payload FROM btl_lab.documents WHERE doc_id LIKE 'BTL_DS04_%' ORDER BY doc_id;
DELETE FROM btl_lab.documents WHERE doc_id LIKE 'BTL_DS04_%';
