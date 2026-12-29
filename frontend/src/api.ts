import type {
  CategoryCount,
  HealthResponse,
  RecentRecommendationItem,
  RecommendRequest,
  RecommendResponse,
  ToolSummary,
} from './types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (typeof errBody.detail === 'string') {
        detail = errBody.detail;
      }
    } catch {
      // Keep generic HTTP error message when response body is not JSON.
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health');
}

export function fetchCategories(): Promise<CategoryCount[]> {
  return requestJson<CategoryCount[]>('/api/categories');
}

export function fetchTools(params?: {
  category?: string;
  localOnly?: boolean;
  pricing?: string;
  query?: string;
}): Promise<ToolSummary[]> {
  const search = new URLSearchParams();
  if (params?.category && params.category !== 'All') {
    search.set('category', params.category);
  }
  if (params?.localOnly) {
    search.set('local_only', 'true');
  }
  if (params?.pricing && params.pricing !== 'All') {
    search.set('pricing', params.pricing);
  }
  if (params?.query && params.query.trim()) {
    search.set('q', params.query.trim());
  }
  const qs = search.toString();
  return requestJson<ToolSummary[]>(`/api/tools${qs ? `?${qs}` : ''}`);
}

export function requestRecommendations(payload: RecommendRequest): Promise<RecommendResponse> {
  return requestJson<RecommendResponse>('/api/recommend', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchRecentRecommendations(limit = 5): Promise<RecentRecommendationItem[]> {
  return requestJson<RecentRecommendationItem[]>(`/api/recommendations/recent?limit=${limit}`);
}
