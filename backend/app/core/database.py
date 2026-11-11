from contextlib import contextmanager
import logging
from typing import Generator, Optional
from psycopg_pool import ConnectionPool
from psycopg import Connection
from app.core.config import settings

logger = logging.getLogger("dbms_backend.database")

_pool: Optional[ConnectionPool] = None


def get_pool() -> Optional[ConnectionPool]:
    """Returns the initialized ConnectionPool or None if not opened."""
    global _pool
    return _pool


def init_db_pool() -> Optional[ConnectionPool]:
    """Initializes the database connection pool using environment settings."""
    global _pool
    if _pool is None:
        # Evaluate required settings before the recoverable pool-open block so
        # invalid deployment configuration fails clearly during application startup.
        conninfo = settings.conninfo
        min_size = settings.DB_POOL_MIN_SIZE
        max_size = settings.DB_POOL_MAX_SIZE
        try:
            logger.info("Initializing PostgreSQL Connection Pool with host=%s db=%s", settings.DB_HOST, settings.DB_NAME)
            _pool = ConnectionPool(
                conninfo=conninfo,
                min_size=min_size,
                max_size=max_size,
                # Open lazily in the background so startup remains non-blocking while
                # still leaving the pool usable by request handlers.
                open=True,
            )
        except Exception as e:
            logger.warning("PostgreSQL Connection Pool creation deferred: %s", e)
            _pool = None
    return _pool


def close_db_pool() -> None:
    """Closes the connection pool on application shutdown."""
    global _pool
    if _pool is not None:
        try:
            _pool.close()
            logger.info("PostgreSQL Connection Pool closed.")
        except Exception as e:
            logger.error("Error closing connection pool: %s", e)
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

