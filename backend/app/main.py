"""AI Nova FastAPI application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import (
    fetch_all_tools,
    fetch_recent_recommendations,
    fetch_stats,
    fetch_tool_by_slug,
    init_database,
    log_recommendation,
)
from app.schemas import (
    CategoryCount,
    HealthResponse,
    RecentRecommendationItem,
    RecommendRequest,
    RecommendResponse,
    ToolSummary,
)
from app.services.ai_provider import describe_ai_provider
from app.services.recommender import recommend_tools

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_database(settings)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI Nova — zero-budget task-to-tool discovery and guided execution API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def _to_tool_summary(item: dict) -> ToolSummary:
    return ToolSummary(
        slug=item["slug"],
        name=item["name"],
        vendor=item["vendor"],
        category=item["category"],
        subcategory=item.get("subcategory", ""),
        secondary_categories=item["secondary_categories"],
        tagline=item["tagline"],
        description=item["description"],
        official_url=item["official_url"],
        developer_url=item.get("developer_url", ""),
        has_web_interface=item.get("has_web_interface", True),
        pricing_model=item["pricing_model"],
        has_free_tier=item["has_free_tier"],
        free_tier_note=item["free_tier_note"],
        requires_signup=item["requires_signup"],
        runs_locally=item["runs_locally"],
        strengths=item["strengths"],
        best_for=item["best_for"],
        limitations=item.get("limitations", []),
        usage_steps=item["usage_steps"],
        verification_note=item["verification_note"],
    )


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "status": "running",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    stats = fetch_stats(settings.database_path)
    engine_mode, engine_note = describe_ai_provider(settings)
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        storage="SQLite (local, seeded from modular JSON catalog)",
        ai_provider=engine_mode,
        ai_provider_note=engine_note,
        budget_mode="strict_zero_cost",
        stats=stats,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@app.get("/api/categories", response_model=list[CategoryCount])
def list_categories() -> list[CategoryCount]:
    tools = fetch_all_tools(settings.database_path)
    counts: dict[str, int] = {}
    for tool in tools:
        cat = tool["category"]
        counts[cat] = counts.get(cat, 0) + 1
    return [CategoryCount(name=k, count=counts[k]) for k in sorted(counts)]


@app.get("/api/tools", response_model=list[ToolSummary])
def list_tools(
    category: str | None = Query(default=None),
    local_only: bool = Query(default=False),
    pricing: str | None = Query(default=None),
    q: str | None = Query(default=None),
) -> list[ToolSummary]:
    tools = fetch_all_tools(settings.database_path)
    if category and category.lower() != "all":
        cat_lower = category.lower()
        tools = [
            t
            for t in tools
            if t["category"].lower() == cat_lower
            or any(sc.lower() == cat_lower for sc in t["secondary_categories"])
        ]
    if local_only:
        tools = [t for t in tools if t["runs_locally"]]
    if pricing and pricing.lower() != "all":
        p_lower = pricing.lower()
        tools = [t for t in tools if t["pricing_model"].lower() == p_lower]
    if q and q.strip():
        needle = q.strip().lower()
        tools = [
            t
            for t in tools
            if needle in t["name"].lower()
            or needle in t["vendor"].lower()
            or needle in t["tagline"].lower()
            or needle in t["description"].lower()
            or needle in t["category"].lower()
            or needle in t.get("subcategory", "").lower()
            or any(needle in bf.lower() for bf in t["best_for"])
            or any(needle in kw.lower() for kw in t["keywords"])
        ]
    return [_to_tool_summary(t) for t in tools]


@app.get("/api/tools/{slug}", response_model=ToolSummary)
def get_tool(slug: str) -> ToolSummary:
    tool = fetch_tool_by_slug(settings.database_path, slug)
    if tool is None:
        raise HTTPException(status_code=404, detail=f"Tool '{slug}' not found.")
    return _to_tool_summary(tool)


@app.post("/api/recommend", response_model=RecommendResponse)
def recommend(payload: RecommendRequest) -> RecommendResponse:
    tools = fetch_all_tools(settings.database_path)
    if not tools:
        raise HTTPException(status_code=503, detail="Curated tool database is empty.")

    engine_mode, engine_note = describe_ai_provider(settings)
    raw_recs, workflow, detected_intents, alternatives = recommend_tools(
        tools=tools,
        task=payload.task,
        constraints=payload.constraints,
        prefer_local=payload.prefer_local,
        no_signup_only=payload.no_signup_only,
    )
    slugs = [item["tool"]["slug"] for item in raw_recs]
    rec_id = log_recommendation(
        db_path=settings.database_path,
        task_query=payload.task.strip(),
        constraints_text=payload.constraints.strip(),
        prefer_local=payload.prefer_local,
        no_signup_only=payload.no_signup_only,
        recommended_slugs=slugs,
        engine_mode=engine_mode,
    )

    return RecommendResponse(
        recommendation_id=rec_id,
        task=payload.task.strip(),
        constraints=payload.constraints.strip(),
        engine_mode=engine_mode,
        engine_note=engine_note,
        detected_intents=detected_intents,
        recommendations=[
            {
                "tool": _to_tool_summary(item["tool"]),
                "match_score": item["match_score"],
                "role_label": item["role_label"],
                "why_suitable": item["why_suitable"],
                "personalized_prompt": item["personalized_prompt"],
                "steps": item["steps"],
            }
            for item in raw_recs
        ],
        alternatives=[_to_tool_summary(alt) for alt in alternatives],
        workflow=workflow,
        disclaimer=(
            "Recommendations are selected from AI Nova's curated catalog using transparent intent and capability scoring. "
            "Always verify current pricing, free-tier limits, and privacy terms on each tool's official website."
        ),
    )


@app.get("/api/recommendations/recent", response_model=list[RecentRecommendationItem])
def list_recent_recommendations(limit: int = Query(default=5, ge=1, le=20)) -> list[RecentRecommendationItem]:
    rows = fetch_recent_recommendations(settings.database_path, limit=limit)
    return [RecentRecommendationItem(**row) for row in rows]
