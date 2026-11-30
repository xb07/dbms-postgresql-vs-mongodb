-- NEW independent Query Tool tab/session; distinct PID from first tab.
SELECT pg_backend_pid() AS verify_session_pid;
SELECT event_id,note FROM btl_lab.tx_events WHERE event_id='BTL_TR05';
-- Clean after screenshot:
-- DELETE FROM btl_lab.tx_events WHERE event_id='BTL_TR05';
