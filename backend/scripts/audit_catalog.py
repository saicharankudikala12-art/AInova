"""Zero-cost catalog validator, duplicate detector, and live URL redirect auditor.

Usage:
    python scripts/audit_catalog.py
    python scripts/audit_catalog.py --check-links
    python scripts/audit_catalog.py --export-merged  # optional: writes legacy data/tools.json snapshot
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.config import get_settings
from app.database import load_catalog_items

REQUIRED_FIELDS = {
    "slug",
    "name",
    "vendor",
    "category",
    "subcategory",
    "tagline",
    "description",
    "official_url",
    "pricing_model",
    "has_free_tier",
    "free_tier_note",
    "requires_signup",
    "runs_locally",
    "strengths",
    "best_for",
    "keywords",
    "limitations",
    "prompt_template",
    "usage_steps",
    "verification_note",
}

ALLOWED_PRICING = {"Free", "Freemium", "Paid", "Free & Open Source"}
ALLOWED_GITHUB_PRODUCT_PREFIXES = ("/features/", "/copilot")


def is_disallowed_repo_url(url: str) -> bool:
    parsed = urllib.parse.urlparse(url)
    host = parsed.netloc.lower().removeprefix("www.")
    path = parsed.path or "/"
    if host in {"gitlab.com", "bitbucket.org", "codeberg.org"}:
        return True
    if host == "github.com":
        if any(path.lower().startswith(prefix) for prefix in ALLOWED_GITHUB_PRODUCT_PREFIXES):
            return False
        return True
    return False


def check_url(item: dict) -> dict:
    url = item["official_url"]
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return {
                    "slug": item["slug"],
                    "url": url,
                    "status": resp.status,
                    "final_url": resp.geturl(),
                    "error": "",
                }
        except urllib.error.HTTPError as exc:
            # Retry with GET when HEAD is blocked/unsupported
            if method == "HEAD" and exc.code in {403, 405, 400, 501}:
                continue
            return {
                "slug": item["slug"],
                "url": url,
                "status": exc.code,
                "final_url": exc.geturl() or url,
                "error": f"HTTP {exc.code}",
            }
        except Exception as exc:  # noqa: BLE001
            if method == "HEAD":
                continue
            return {
                "slug": item["slug"],
                "url": url,
                "status": 0,
                "final_url": "",
                "error": f"{type(exc).__name__}: {exc}",
            }
    return {"slug": item["slug"], "url": url, "status": 0, "final_url": "", "error": "Unknown error"}


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit AI Nova modular catalog.")
    parser.add_argument("--check-links", action="store_true", help="Perform live HTTP checks on official_url.")
    parser.add_argument("--export-merged", action="store_true", help="Write merged snapshot to backend/data/tools.json.")
    args = parser.parse_args()

    settings = get_settings()
    items = load_catalog_items(settings)
    errors: list[str] = []

    seen_slugs: set[str] = set()
    seen_names: set[str] = set()
    seen_urls: set[str] = set()
    cat_counts: Counter[str] = Counter()
    pricing_counts: Counter[str] = Counter()

    for item in items:
        slug = item.get("slug", "<missing>")
        missing = [f for f in sorted(REQUIRED_FIELDS) if f not in item]
        if missing:
            errors.append(f"[{slug}] Missing fields: {missing}")

        if not re.fullmatch(r"[a-z0-9-]+", slug):
            errors.append(f"[{slug}] Invalid slug format")
        if slug in seen_slugs:
            errors.append(f"[{slug}] Duplicate slug")
        seen_slugs.add(slug)

        norm_name = item.get("name", "").strip().lower()
        if norm_name in seen_names:
            errors.append(f"[{slug}] Duplicate name: {item.get('name')}")
        seen_names.add(norm_name)

        url = item.get("official_url", "")
        if not url.startswith("https://"):
            errors.append(f"[{slug}] official_url must use https:// ({url})")
        if is_disallowed_repo_url(url):
            errors.append(f"[{slug}] DISALLOWED repository URL as official_url: {url}")
        norm_url = url.rstrip("/").lower()
        if norm_url in seen_urls:
            errors.append(f"[{slug}] Duplicate official_url: {url}")
        seen_urls.add(norm_url)

        pricing = item.get("pricing_model", "")
        if pricing not in ALLOWED_PRICING:
            errors.append(f"[{slug}] Invalid pricing_model: {pricing}")
        pricing_counts[pricing] += 1

        if pricing == "Paid" and item.get("has_free_tier"):
            errors.append(f"[{slug}] Inconsistent pricing: Paid with has_free_tier=True")
        if pricing in {"Free", "Free & Open Source"} and not item.get("has_free_tier"):
            errors.append(f"[{slug}] Inconsistent pricing: {pricing} with has_free_tier=False")

        cat_counts[item.get("category", "<missing>")] += 1

    print(f"Total curated tools: {len(items)}")
    print(f"Primary categories ({len(cat_counts)}):")
    for cat, cnt in sorted(cat_counts.items()):
        print(f"  - {cat}: {cnt}")
    print("Pricing distribution:")
    for model, cnt in sorted(pricing_counts.items()):
        print(f"  - {model}: {cnt}")

    if args.check_links:
        print("\nChecking live HTTP responses for all official_url entries...")
        results = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
            for res in pool.map(check_url, items):
                results.append(res)

        ok_2xx = [r for r in results if 200 <= r["status"] < 400]
        bot_403 = [r for r in results if r["status"] in {403, 429}]
        broken = [r for r in results if r["status"] == 0 or (r["status"] >= 400 and r["status"] not in {403, 429})]
        redirected = [
            r for r in results
            if r["final_url"]
            and r["final_url"].rstrip("/").lower() != r["url"].rstrip("/").lower()
            and urllib.parse.urlparse(r["final_url"]).netloc.removeprefix("www.")
            != urllib.parse.urlparse(r["url"]).netloc.removeprefix("www.")
        ]

        print(f"  2xx/3xx OK: {len(ok_2xx)}")
        print(f"  403/429 (bot protection — verify manually if needed): {len(bot_403)}")
        for r in bot_403:
            print(f"    [BOT-{r['status']}] {r['slug']}: {r['url']}")
        if redirected:
            print(f"  Cross-domain redirects ({len(redirected)}):")
            for r in redirected:
                print(f"    [REDIR] {r['slug']}: {r['url']} -> {r['final_url']}")
        if broken:
            print(f"  BROKEN / UNREACHABLE ({len(broken)}):")
            for r in broken:
                print(f"    [FAIL] {r['slug']}: {r['url']} ({r['error']})")
                errors.append(f"[{r['slug']}] Broken URL: {r['url']} ({r['error']})")

    if args.export_merged:
        settings.tools_seed_path.write_text(
            json.dumps(items, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        print(f"\nExported merged snapshot to {settings.tools_seed_path}")

    if errors:
        print("\nAUDIT ERRORS:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print("\nCatalog schema audit PASSED with 0 errors.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
