"""Migration runner for dbms_sales_app database."""
import os
import sys
from pathlib import Path
import psycopg

# Ensure backend root is on sys.path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.core.config import settings


def apply_migrations():
    migrations_dir = Path(__file__).resolve().parent
    sql_files = sorted(migrations_dir.glob("*.sql"))

    print(f"Connecting to {settings.DB_NAME} at {settings.DB_HOST}:{settings.DB_PORT} as {settings.DB_USER}...")
    with psycopg.connect(settings.conninfo) as conn:
        with conn.cursor() as cur:
            # Create migrations tracking table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    version TEXT PRIMARY KEY,
                    applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # Fetch applied migrations
            cur.execute("SELECT version FROM schema_migrations;")
            applied = {row[0] for row in cur.fetchall()}

            for sql_file in sql_files:
                filename = sql_file.name
                if filename in applied:
                    print(f"  [SKIPPED] {filename} (already applied)")
                    continue

                print(f"  [APPLYING] {filename}...")
                content = sql_file.read_text(encoding="utf-8")
                cur.execute(content)
                cur.execute(
                    "INSERT INTO schema_migrations (version) VALUES (%s);",
                    (filename,),
                )
                conn.commit()
                print(f"  [SUCCESS] {filename} applied successfully.")

    print("All migrations up to date.")


if __name__ == "__main__":
    apply_migrations()

