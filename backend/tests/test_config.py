import os
import unittest
from unittest.mock import patch

from psycopg.conninfo import conninfo_to_dict

from app.core.config import Settings


class SettingsDatabaseTargetTests(unittest.TestCase):
    def test_local_target_uses_local_values_without_neon_ssl_options(self):
        environment = {
            "DB_TARGET": "  LoCaL  ",
            "LOCAL_DB_HOST": "127.0.0.1",
            "LOCAL_DB_PORT": "5433",
            "LOCAL_DB_NAME": "local_sales",
            "LOCAL_DB_USER": "local_user",
            "LOCAL_DB_PASSWORD": "local password",
        }
        with patch.dict(os.environ, environment, clear=True):
            settings = Settings()
            parsed = conninfo_to_dict(settings.conninfo)

            self.assertEqual(settings.DB_HOST, "127.0.0.1")
            self.assertEqual(settings.DB_PORT, 5433)
            self.assertEqual(settings.DB_NAME, "local_sales")
            self.assertEqual(settings.DB_USER, "local_user")
            self.assertTrue(parsed.get("sslmode") is None, "local should not force sslmode")
            self.assertTrue(
                parsed.get("channel_binding") is None,
                "local should not force channel binding",
            )

    def test_neon_target_uses_neon_values_and_requires_secure_connection(self):
        environment = {
            "DB_TARGET": " NEON ",
            "NEON_DB_HOST": "ep.example.neon.tech",
            "NEON_DB_PORT": "5432",
            "NEON_DB_NAME": "sales",
            "NEON_DB_USER": "sales_owner",
            "NEON_DB_PASSWORD": "neon-password",
        }
        with patch.dict(os.environ, environment, clear=True):
            settings = Settings()
            parsed = conninfo_to_dict(settings.conninfo)

            self.assertEqual(settings.DB_HOST, "ep.example.neon.tech")
            self.assertEqual(settings.DB_NAME, "sales")
            self.assertEqual(parsed.get("sslmode"), "require")
            self.assertEqual(parsed.get("channel_binding"), "require")

    def test_unsupported_target_raises_clear_error(self):
        with patch.dict(os.environ, {"DB_TARGET": "remote"}, clear=True):
            with self.assertRaisesRegex(ValueError, "Unsupported DB_TARGET"):
                _ = Settings().DB_HOST

    def test_conninfo_safely_round_trips_password_special_characters(self):
        password = "space $ slash\\ quote' double\""
        environment = {
            "DB_TARGET": "local",
            "LOCAL_DB_PASSWORD": password,
        }
        with patch.dict(os.environ, environment, clear=True):
            parsed = conninfo_to_dict(Settings().conninfo)
            self.assertTrue(parsed.get("password") == password, "password should round-trip")

    def test_missing_target_and_optional_values_keep_local_defaults(self):
        with patch.dict(os.environ, {}, clear=True):
            settings = Settings()
            self.assertEqual(settings.DB_TARGET, "local")
            self.assertEqual(settings.DB_HOST, "localhost")
            self.assertEqual(settings.DB_PORT, 5432)
            self.assertEqual(settings.DB_NAME, "dbms_sales_app")
            self.assertEqual(settings.DB_USER, "postgres")
            self.assertEqual(settings.DB_PASSWORD, "")
            self.assertEqual(settings.DB_POOL_MIN_SIZE, 2)
            self.assertEqual(settings.DB_POOL_MAX_SIZE, 10)

    def test_legacy_local_variables_remain_supported_without_new_target_settings(self):
        environment = {
            "DB_HOST": "legacy.local",
            "DB_PORT": "5544",
            "DB_NAME": "legacy_sales",
            "DB_USER": "legacy_user",
            "DB_PASSWORD": "legacy-password",
        }
        with patch.dict(os.environ, environment, clear=True):
            settings = Settings()
            self.assertEqual(settings.DB_HOST, "legacy.local")
            self.assertEqual(settings.DB_PORT, 5544)
            self.assertEqual(settings.DB_NAME, "legacy_sales")
            self.assertEqual(settings.DB_USER, "legacy_user")

    def test_explicit_target_disables_legacy_fallback(self):
        environment = {
            "DB_TARGET": "local",
            "DB_HOST": "legacy.local",
        }
        with patch.dict(os.environ, environment, clear=True):
            self.assertEqual(Settings().DB_HOST, "localhost")

    def test_neon_requires_target_specific_credentials(self):
        with patch.dict(os.environ, {"DB_TARGET": "neon"}, clear=True):
            with self.assertRaisesRegex(ValueError, "NEON_DB_HOST must be configured"):
                _ = Settings().DB_HOST


if __name__ == "__main__":
    unittest.main()
