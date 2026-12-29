"""SQLite database setup, modular JSON catalog loading, and safe schema migration."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from app.config import Settings

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS tools (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    vendor TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL DEFAULT '',
    secondary_categories TEXT NOT NULL DEFAULT '[]',
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    official_url TEXT NOT NULL,
    developer_url TEXT NOT NULL DEFAULT '',
    has_web_interface INTEGER NOT NULL DEFAULT 1,
    pricing_model TEXT NOT NULL,
    has_free_tier INTEGER NOT NULL DEFAULT 1,
    free_tier_note TEXT NOT NULL,
    requires_signup INTEGER NOT NULL DEFAULT 0,
    runs_locally INTEGER NOT NULL DEFAULT 0,
    strengths TEXT NOT NULL DEFAULT '[]',
    best_for TEXT NOT NULL DEFAULT '[]',
    keywords TEXT NOT NULL DEFAULT '[]',
    limitations TEXT NOT NULL DEFAULT '[]',
    prompt_template TEXT NOT NULL,
    usage_steps TEXT NOT NULL DEFAULT '[]',
    verification_note TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendation_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_query TEXT NOT NULL,
    constraints_text TEXT NOT NULL DEFAULT '',
    prefer_local INTEGER NOT NULL DEFAULT 0,
    no_signup_only INTEGER NOT NULL DEFAULT 0,
    recommended_slugs TEXT NOT NULL DEFAULT '[]',
    engine_mode TEXT NOT NULL,
    created_at TEXT NOT NULL
);
"""

MIGRATION_COLUMNS: tuple[tuple[str, str], ...] = (
    ("subcategory", "TEXT NOT NULL DEFAULT ''"),
    ("developer_url", "TEXT NOT NULL DEFAULT ''"),
    ("has_web_interface", "INTEGER NOT NULL DEFAULT 1"),
    ("limitations", "TEXT NOT NULL DEFAULT '[]'"),
)


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def load_catalog_items(settings: Settings) -> list[dict]:
    """Load tools from modular data/catalog/*.json files (fallback to legacy tools.json)."""
    catalog_dir: Path = settings.tools_catalog_dir
    if catalog_dir.is_dir():
        json_files = sorted(catalog_dir.glob("*.json"))
        if json_files:
            items: list[dict] = []
            seen_slugs: set[str] = set()
            for file_path in json_files:
                chunk = json.loads(file_path.read_text(encoding="utf-8"))
                if not isinstance(chunk, list):
                    raise ValueError(f"Catalog file {file_path.name} must contain a JSON array.")
                for entry in chunk:
                    slug = entry["slug"]
                    if slug in seen_slugs:
                        raise ValueError(f"Duplicate tool slug '{slug}' in {file_path.name}.")
                    seen_slugs.add(slug)
                    items.append(entry)
            return items

    seed_path: Path = settings.tools_seed_path
    if seed_path.exists():
        return json.loads(seed_path.read_text(encoding="utf-8"))
    return []


def _ensure_migrations(conn: sqlite3.Connection) -> None:
    existing = {row[1] for row in conn.execute("PRAGMA table_info(tools)").fetchall()}
    for col_name, col_def in MIGRATION_COLUMNS:
        if col_name not in existing:
            conn.execute(f"ALTER TABLE tools ADD COLUMN {col_name} {col_def}")


def init_database(settings: Settings) -> dict[str, int]:
    """Ensure SQLite schema exists, migrate columns safely, and seed curated tools."""
    db_path: Path = settings.database_path
    db_path.parent.mkdir(parents=True, exist_ok=True)

    raw_tools = load_catalog_items(settings)
    seeded_count = 0

    with sqlite3.connect(db_path) as conn:
        conn.row_factory = sqlite3.Row
        conn.executescript(SCHEMA_SQL)
        _ensure_migrations(conn)

        now = _utc_now_iso()
        active_slugs: set[str] = set()
        for item in raw_tools:
            active_slugs.add(item["slug"])
            conn.execute(
                """
                INSERT INTO tools (
                    slug, name, vendor, category, subcategory, secondary_categories,
                    tagline, description, official_url, developer_url, has_web_interface,
                    pricing_model, has_free_tier, free_tier_note, requires_signup,
                    runs_locally, strengths, best_for, keywords, limitations,
                    prompt_template, usage_steps, verification_note, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(slug) DO UPDATE SET
                    name = excluded.name,
                    vendor = excluded.vendor,
                    category = excluded.category,
                    subcategory = excluded.subcategory,
                    secondary_categories = excluded.secondary_categories,
                    tagline = excluded.tagline,
                    description = excluded.description,
                    official_url = excluded.official_url,
                    developer_url = excluded.developer_url,
                    has_web_interface = excluded.has_web_interface,
                    pricing_model = excluded.pricing_model,
                    has_free_tier = excluded.has_free_tier,
                    free_tier_note = excluded.free_tier_note,
                    requires_signup = excluded.requires_signup,
                    runs_locally = excluded.runs_locally,
                    strengths = excluded.strengths,
                    best_for = excluded.best_for,
                    keywords = excluded.keywords,
                    limitations = excluded.limitations,
                    prompt_template = excluded.prompt_template,
                    usage_steps = excluded.usage_steps,
                    verification_note = excluded.verification_note,
                    updated_at = excluded.updated_at
                """,
                (
                    item["slug"],
                    item["name"],
                    item["vendor"],
                    item["category"],
                    item.get("subcategory", ""),
                    json.dumps(item.get("secondary_categories", [])),
                    item["tagline"],
                    item["description"],
                    item["official_url"],
                    item.get("developer_url", ""),
                    1 if item.get("has_web_interface", True) else 0,
                    item["pricing_model"],
                    1 if item.get("has_free_tier", True) else 0,
                    item["free_tier_note"],
                    1 if item.get("requires_signup", False) else 0,
                    1 if item.get("runs_locally", False) else 0,
                    json.dumps(item.get("strengths", [])),
                    json.dumps(item.get("best_for", [])),
                    json.dumps(item.get("keywords", [])),
                    json.dumps(item.get("limitations", [])),
                    item["prompt_template"],
                    json.dumps(item.get("usage_steps", [])),
                    item.get("verification_note", ""),
                    now,
                ),
            )
            seeded_count += 1

        # Remove rows whose slugs are no longer in the authoritative catalog.
        if active_slugs:
            placeholders = ",".join("?" for _ in active_slugs)
            conn.execute(
                f"DELETE FROM tools WHERE slug NOT IN ({placeholders})",
                tuple(active_slugs),
            )

        conn.commit()
        total_tools = conn.execute("SELECT COUNT(*) FROM tools").fetchone()[0]
    return {"seeded": seeded_count, "total_tools": total_tools}


@contextmanager
def get_connection(db_path: Path) -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def _safe_json_list(value: str | None) -> list[str]:
    if not value:
        return []
    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, list) else []
    except (TypeError, json.JSONDecodeError):
        return []


def row_to_tool_dict(row: sqlite3.Row) -> dict:
    """Convert a SQLite tool row into a structured JSON-ready dict."""
    keys = row.keys()
    return {
        "slug": row["slug"],
        "name": row["name"],
        "vendor": row["vendor"],
        "category": row["category"],
        "subcategory": row["subcategory"] if "subcategory" in keys else "",
        "secondary_categories": _safe_json_list(row["secondary_categories"]),
        "tagline": row["tagline"],
        "description": row["description"],
        "official_url": row["official_url"],
        "developer_url": row["developer_url"] if "developer_url" in keys else "",
        "has_web_interface": bool(row["has_web_interface"]) if "has_web_interface" in keys else True,
        "pricing_model": row["pricing_model"],
        "has_free_tier": bool(row["has_free_tier"]),
        "free_tier_note": row["free_tier_note"],
        "requires_signup": bool(row["requires_signup"]),
        "runs_locally": bool(row["runs_locally"]),
        "strengths": _safe_json_list(row["strengths"]),
        "best_for": _safe_json_list(row["best_for"]),
        "keywords": _safe_json_list(row["keywords"]),
        "limitations": _safe_json_list(row["limitations"]) if "limitations" in keys else [],
        "prompt_template": row["prompt_template"],
        "usage_steps": _safe_json_list(row["usage_steps"]),
        "verification_note": row["verification_note"],
        "updated_at": row["updated_at"],
    }


def fetch_all_tools(db_path: Path) -> list[dict]:
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT * FROM tools ORDER BY category, name").fetchall()
    return [row_to_tool_dict(row) for row in rows]


def fetch_tool_by_slug(db_path: Path, slug: str) -> dict | None:
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM tools WHERE slug = ?", (slug,)).fetchone()
    return row_to_tool_dict(row) if row else None


def log_recommendation(
    db_path: Path,
    task_query: str,
    constraints_text: str,
    prefer_local: bool,
    no_signup_only: bool,
    recommended_slugs: list[str],
    engine_mode: str,
) -> int:
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO recommendation_logs (
                task_query, constraints_text, prefer_local, no_signup_only,
                recommended_slugs, engine_mode, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                task_query,
                constraints_text,
                1 if prefer_local else 0,
                1 if no_signup_only else 0,
                json.dumps(recommended_slugs),
                engine_mode,
                _utc_now_iso(),
            ),
        )
        conn.commit()
        return int(cursor.lastrowid)


def fetch_stats(db_path: Path) -> dict[str, int]:
    with get_connection(db_path) as conn:
        tools_count = conn.execute("SELECT COUNT(*) FROM tools").fetchone()[0]
        local_tools_count = conn.execute(
            "SELECT COUNT(*) FROM tools WHERE runs_locally = 1"
        ).fetchone()[0]
        categories_count = conn.execute(
            "SELECT COUNT(DISTINCT category) FROM tools"
        ).fetchone()[0]
        recommendations_count = conn.execute(
            "SELECT COUNT(*) FROM recommendation_logs"
        ).fetchone()[0]
    return {
        "total_tools": int(tools_count),
        "local_tools": int(local_tools_count),
        "categories": int(categories_count),
        "recommendations_saved": int(recommendations_count),
    }


def fetch_recent_recommendations(db_path: Path, limit: int = 5) -> list[dict]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT id, task_query, constraints_text, prefer_local, no_signup_only,
                   recommended_slugs, engine_mode, created_at
            FROM recommendation_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [
        {
            "id": row["id"],
            "task_query": row["task_query"],
            "constraints_text": row["constraints_text"],
            "prefer_local": bool(row["prefer_local"]),
            "no_signup_only": bool(row["no_signup_only"]),
            "recommended_slugs": _safe_json_list(row["recommended_slugs"]),
            "engine_mode": row["engine_mode"],
            "created_at": row["created_at"],
        }
        for row in rows
    ]
