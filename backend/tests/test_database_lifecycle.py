import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from psycopg_pool import PoolTimeout

from app.core import database
from app.main import app, lifespan


class DatabaseLifecycleTests(unittest.TestCase):
    def setUp(self):
        database.close_db_pool()

    def tearDown(self):
        database.close_db_pool()

    @patch("app.core.database.settings")
    @patch("app.core.database.ConnectionPool")
    def test_successful_initialization_opens_waits_and_verifies(self, pool_class, settings):
        settings.conninfo = "host=localhost"
        settings.DB_POOL_MIN_SIZE = 2
        settings.DB_POOL_MAX_SIZE = 10
        pool = pool_class.return_value

        result = database.init_db_pool()

        self.assertIs(result, pool)
        self.assertIs(database.get_pool(), pool)
        pool_class.assert_called_once_with(
            conninfo="host=localhost", min_size=2, max_size=10,
            open=False, timeout=database.POOL_STARTUP_TIMEOUT,
        )
        pool.open.assert_called_once_with(wait=True, timeout=database.POOL_STARTUP_TIMEOUT)
        pool.connection.return_value.__enter__.return_value.execute.assert_called_once_with("SELECT 1")

    @patch("app.core.database.settings")
    @patch("app.core.database.ConnectionPool")
    def test_initialization_failure_closes_and_does_not_publish_pool(self, pool_class, settings):
        settings.conninfo = "host=localhost"
        settings.DB_POOL_MIN_SIZE = 2
        settings.DB_POOL_MAX_SIZE = 10
        pool = pool_class.return_value
        pool.open.side_effect = OSError("private connection details")

        with self.assertRaisesRegex(RuntimeError, "startup failed") as raised:
            database.init_db_pool()

        self.assertNotIn("private connection details", str(raised.exception))
        pool.close.assert_called_once_with()
        self.assertIsNone(database.get_pool())

    @patch("app.core.database.settings")
    @patch("app.core.database.ConnectionPool")
    def test_pool_timeout_fails_startup_and_closes_pool(self, pool_class, settings):
        settings.conninfo = "host=localhost"
        settings.DB_POOL_MIN_SIZE = 2
        settings.DB_POOL_MAX_SIZE = 10
        pool = pool_class.return_value
        pool.open.side_effect = PoolTimeout("connection timeout")

        with self.assertRaisesRegex(RuntimeError, "timed out"):
            database.init_db_pool()

        pool.close.assert_called_once_with()
        self.assertIsNone(database.get_pool())

    @patch("app.core.database.settings")
    @patch("app.core.database.ConnectionPool")
    def test_startup_lifespan_raises_when_database_unavailable(self, pool_class, settings):
        settings.conninfo = "host=localhost"
        settings.DB_POOL_MIN_SIZE = 2
        settings.DB_POOL_MAX_SIZE = 10
        pool_class.return_value.open.side_effect = OSError("unavailable")

        with self.assertRaisesRegex(RuntimeError, "startup failed"):
            with TestClient(app):
                self.fail("application startup should not complete")

        pool_class.return_value.close.assert_called_once_with()
        self.assertIsNone(database.get_pool())

    def test_readiness_success_and_unavailable_paths(self):
        pool = MagicMock()
        database._pool = pool
        with patch("app.main.init_db_pool", return_value=pool), patch("app.main.close_db_pool"):
            with TestClient(app) as client:
                ready = client.get("/api/ready")
                self.assertEqual(ready.status_code, 200)
                pool.connection.return_value.__enter__.return_value.execute.assert_called_once_with("SELECT 1")

                pool.connection.return_value.__enter__.return_value.execute.side_effect = OSError("secret host data")
                failed_query = client.get("/api/ready")
                self.assertEqual(failed_query.status_code, 503)
                self.assertNotIn("secret host data", failed_query.text)

                pool.connection.side_effect = PoolTimeout("wait timeout")
                timeout = client.get("/api/ready")
                self.assertEqual(timeout.status_code, 503)
        database._pool = None

    def test_readiness_without_pool_returns_503_and_liveness_stays_200(self):
        database._pool = None
        with patch("app.main.init_db_pool", return_value=None), patch("app.main.close_db_pool"):
            with TestClient(app) as client:
                self.assertEqual(client.get("/api/health").status_code, 200)
                missing_pool = client.get("/api/ready")
                self.assertEqual(missing_pool.status_code, 503)
                self.assertNotIn("host", missing_pool.text.lower())

    @patch("app.core.database.settings")
    @patch("app.core.database.ConnectionPool")
    def test_repeated_init_shutdown_does_not_reuse_stale_pool(self, pool_class, settings):
        settings.conninfo = "host=localhost"
        settings.DB_POOL_MIN_SIZE = 1
        settings.DB_POOL_MAX_SIZE = 2
        first_pool = MagicMock()
        second_pool = MagicMock()
        pool_class.side_effect = [first_pool, second_pool]

        self.assertIs(database.init_db_pool(), first_pool)
        database.close_db_pool()
        self.assertIsNone(database.get_pool())
        self.assertIs(database.init_db_pool(), second_pool)
        database.close_db_pool()

        first_pool.close.assert_called_once_with()
        second_pool.close.assert_called_once_with()
        self.assertIsNone(database.get_pool())


if __name__ == "__main__":
    unittest.main()
