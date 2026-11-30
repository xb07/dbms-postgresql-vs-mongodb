-- After reset A=100: two atomic updates preserve both deltas.
UPDATE btl_lab.items SET qty=qty+10 WHERE id='A';
UPDATE btl_lab.items SET qty=qty-1 WHERE id='A';
SELECT qty AS correct_109 FROM btl_lab.items WHERE id='A';
-- End reset:
UPDATE btl_lab.items SET qty=100 WHERE id='A';
