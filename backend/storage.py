import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path

from flask import current_app


@contextmanager
def database():
    path = Path(current_app.config["DATABASE"])
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path)) as connection, connection:
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript("""
            CREATE TABLE IF NOT EXISTS articles (
                id TEXT PRIMARY KEY, data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS searches (
                id TEXT PRIMARY KEY, language TEXT NOT NULL, articles TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS summaries (
                search_id TEXT NOT NULL REFERENCES searches(id),
                language TEXT NOT NULL, data TEXT NOT NULL,
                PRIMARY KEY (search_id, language)
            );
            CREATE TABLE IF NOT EXISTS framing_sources (
                link TEXT PRIMARY KEY, article TEXT NOT NULL, expires_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS framing_reviews (
                key TEXT PRIMARY KEY, review TEXT NOT NULL, expires_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS recordings (
                id TEXT PRIMARY KEY, audio BLOB NOT NULL
            );
            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
                message TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        """)
        connection.execute("BEGIN")
        yield connection
