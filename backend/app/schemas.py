"""Pydantic models for API requests and responses."""

from __future__ import annotations

from pydantic import BaseModel, Field


class ToolSummary(BaseModel):
    slug: str
    name: str
    vendor: str
    category: str
    subcategory: str = ""
    secondary_categories: list[str]
    tagline: str
    description: str
    official_url: str
    developer_url: str = ""
    has_web_interface: bool = True
    pricing_model: str
    has_free_tier: bool
    free_tier_note: str
    requires_signup: bool
    runs_locally: bool
    strengths: list[str]
    best_for: list[str]
    limitations: list[str] = Field(default_factory=list)
    usage_steps: list[str]
    verification_note: str


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    storage: str
    ai_provider: str
    ai_provider_note: str
    budget_mode: str
    stats: dict[str, int]
    timestamp: str


class CategoryCount(BaseModel):
    name: str
    count: int


class RecommendRequest(BaseModel):
    task: str = Field(..., min_length=3, max_length=600, description="User goal or task description")
    constraints: str = Field(
        default="",
        max_length=400,
        description="Optional constraints like deadline, skill level, hardware, or format",
    )
    prefer_local: bool = Field(
        default=False,
        description="Prioritize open-source tools that run locally on the user's computer",
    )
    no_signup_only: bool = Field(
        default=False,
        description="Filter to tools that can be explored without mandatory signup where possible",
    )


class RecommendedTool(BaseModel):
    tool: ToolSummary
    match_score: int
    role_label: str = ""
    why_suitable: str
    personalized_prompt: str
    steps: list[str]


class WorkflowStep(BaseModel):
    step_number: int
    tool_name: str
    tool_slug: str
    role: str
    action: str


class RecommendResponse(BaseModel):
    recommendation_id: int
    task: str
    constraints: str
    engine_mode: str
    engine_note: str
    detected_intents: list[str] = Field(default_factory=list)
    recommendations: list[RecommendedTool]
    alternatives: list[ToolSummary] = Field(default_factory=list)
    workflow: list[WorkflowStep]
    disclaimer: str


class RecentRecommendationItem(BaseModel):
    id: int
    task_query: str
    constraints_text: str
    prefer_local: bool
    no_signup_only: bool
    recommended_slugs: list[str]
    engine_mode: str
    created_at: str
