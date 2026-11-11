from contextlib import contextmanager
import logging
from typing import Generator, Optional
from psycopg_pool import ConnectionPool
from psycopg_pool import PoolTimeout
from psycopg import Connection
from app.core.config import settings

logger = logging.getLogger("dbms_backend.database")

_pool: Optional[ConnectionPool] = None
POOL_STARTUP_TIMEOUT = 10.0


def get_pool() -> Optional[ConnectionPool]:
    """Returns the initialized ConnectionPool or None if not opened."""
    global _pool
    return _pool


def init_db_pool() -> ConnectionPool:
    """Open the pool and confirm its minimum connections before startup succeeds."""
    global _pool
    if _pool is not None:
        return _pool

    # Resolve required configuration before constructing the pool. Do not log
    # conninfo because it contains credentials.
    conninfo = settings.conninfo
    min_size = settings.DB_POOL_MIN_SIZE
    max_size = settings.DB_POOL_MAX_SIZE
    pool = ConnectionPool(
        conninfo=conninfo,
        min_size=min_size,
        max_size=max_size,
        open=False,
        timeout=POOL_STARTUP_TIMEOUT,
    )
    try:
        logger.info("Opening PostgreSQL connection pool (min_size=%s)", min_size)
        pool.open(wait=True, timeout=POOL_STARTUP_TIMEOUT)
        # A ready pool can still have lost all connections between open and use.
        with pool.connection(timeout=POOL_STARTUP_TIMEOUT) as conn:
            conn.execute("SELECT 1")
    except Exception as exc:
        try:
            pool.close()
        finally:
            _pool = None
        if isinstance(exc, PoolTimeout):
            logger.error("PostgreSQL connection pool did not become ready before startup timeout")
            raise RuntimeError("Database connection pool startup timed out.") from exc
        logger.error("PostgreSQL connection pool startup failed")
        raise RuntimeError("Database connection pool startup failed.") from exc

    _pool = pool
    logger.info("PostgreSQL connection pool is ready")
    return pool


def close_db_pool() -> None:
    """Closes the connection pool on application shutdown."""
    global _pool
    if _pool is not None:
        try:
            _pool.close()
            logger.info("PostgreSQL connection pool closed")
        except Exception:
            logger.exception("Error closing PostgreSQL connection pool")
        finally:
            _pool = None


@contextmanager
def get_db_connection() -> Generator[Optional[Connection], None, None]:
    """Context manager yielding a pooled connection if available."""
    pool = get_pool()
    if pool is None:
        raise RuntimeError("Database connection pool is not initialized.")
    with pool.connection() as conn:
        yield conn

