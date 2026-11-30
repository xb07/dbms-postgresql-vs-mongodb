SELECT pg_backend_pid() AS this_connection_pid, current_database() AS db_name;
SELECT pid,state,wait_event_type,wait_event,pg_blocking_pids(pid) AS blocked_by,
       LEFT(query,120) AS latest_sql
FROM pg_stat_activity WHERE datname=current_database()
AND pid<>pg_backend_pid() ORDER BY pid;
