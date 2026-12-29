"""Configurable AI provider status helper (₹0-safe, no paid API calls).

By default, AI Nova runs in `none` mode using deterministic matching over the
curated SQLite tool database. This keeps development strictly ₹0 and offline.
Future phases can optionally enable free local models (Ollama) or a user's own
free-tier API key (e.g., Google AI Studio) without changing the frontend contract.
"""

from __future__ import annotations

from app.config import Settings


def describe_ai_provider(settings: Settings) -> tuple[str, str]:
    provider = settings.ai_provider
    if provider == "ollama":
        return (
            "ollama (configured — local integration planned)",
            f"Target local runtime: {settings.ollama_base_url} ({settings.ollama_model}). Falling back to local rules until enabled.",
        )
    if provider == "gemini_free":
        if settings.gemini_api_key_configured:
            return (
                "gemini_free (key present — adapter planned)",
                "Optional free-tier adapter is not invoked in v0.1 foundation. Using deterministic curated-database matching.",
            )
        return (
            "none (fallback — no GEMINI_API_KEY set)",
            "No API key configured. Using built-in zero-cost curated matching.",
        )
    return (
        "local-rules",
        "Built-in deterministic matching over the curated SQLite database. Zero API keys, zero cost.",
    )
