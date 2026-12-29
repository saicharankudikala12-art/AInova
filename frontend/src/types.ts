export interface HealthStats {
  total_tools: number;
  local_tools: number;
  categories: number;
  recommendations_saved: number;
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
  storage: string;
  ai_provider: string;
  ai_provider_note: string;
  budget_mode: string;
  stats: HealthStats;
  timestamp: string;
}

export interface ToolSummary {
  slug: string;
  name: string;
  vendor: string;
  category: string;
  subcategory?: string;
  secondary_categories: string[];
  tagline: string;
  description: string;
  official_url: string;
  developer_url?: string;
  has_web_interface?: boolean;
  pricing_model: string;
  has_free_tier: boolean;
  free_tier_note: string;
  requires_signup: boolean;
  runs_locally: boolean;
  strengths: string[];
  best_for: string[];
  limitations?: string[];
  usage_steps: string[];
  verification_note: string;
}

export interface CategoryCount {
  name: string;
  count: number;
}

export interface RecommendRequest {
  task: string;
  constraints: string;
  prefer_local: boolean;
  no_signup_only: boolean;
}

export interface RecommendedTool {
  tool: ToolSummary;
  match_score: number;
  role_label?: string;
  why_suitable: string;
  personalized_prompt: string;
  steps: string[];
}

export interface WorkflowStep {
  step_number: number;
  tool_name: string;
  tool_slug: string;
  role: string;
  action: string;
}

export interface RecommendResponse {
  recommendation_id: number;
  task: string;
  constraints: string;
  engine_mode: string;
  engine_note: string;
  detected_intents?: string[];
  recommendations: RecommendedTool[];
  alternatives?: ToolSummary[];
  workflow: WorkflowStep[];
  disclaimer: string;
}

export interface RecentRecommendationItem {
  id: number;
  task_query: string;
  constraints_text: string;
  prefer_local: boolean;
  no_signup_only: boolean;
  recommended_slugs: string[];
  engine_mode: string;
  created_at: string;
}
