-- TAB C, third independent connection. Run repeatedly while conflict is pending.
SELECT pid,state,wait_event_type,wait_event,pg_blocking_pids(pid) AS blocked_by,
LEFT(query,110) AS latest_query
FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid()
AND (wait_event_type='Lock' OR state='idle in transaction') ORDER BY pid;
