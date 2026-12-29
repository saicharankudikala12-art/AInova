import { AlertCircle, ExternalLink, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import type { RecommendResponse, RecommendedTool, ToolSummary } from '../types';
import { ToolCard } from './ToolCard';

interface RecommendationResultsProps {
  loading: boolean;
  error: string | null;
  result: RecommendResponse | null;
  onRetry: () => void;
  onReset: () => void;
  onViewGuide: (rec: RecommendedTool) => void;
  onViewAlternativeGuide: (tool: ToolSummary) => void;
}

export function RecommendationResults({
  loading,
  error,
  result,
  onRetry,
  onReset,
  onViewGuide,
  onViewAlternativeGuide,
}: RecommendationResultsProps) {
  if (!loading && !error && !result) {
    return null;
  }

  return (
    <section
      id="recommendations"
      aria-live="polite"
      aria-busy={loading}
      className="border-b border-[var(--border-subtle)] bg-[#080c1a] px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        {loading && (
          <div>
            <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--violet-bright)]">
              <Sparkles className="h-4 w-4 animate-pulse text-[var(--cyan)]" aria-hidden="true" />
              <span>Matching the best AI tools and building your workflow…</span>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="glass-card flex h-72 flex-col gap-3 p-6"
                  aria-hidden="true"
                >
                  <div className="nova-skeleton h-4 w-24 rounded-full" />
                  <div className="nova-skeleton h-6 w-40 rounded-lg" />
                  <div className="nova-skeleton h-14 w-full rounded-lg" />
                  <div className="nova-skeleton h-16 w-full rounded-xl" />
                  <div className="mt-auto nova-skeleton h-11 w-full rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="glass-card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
            style={{
              backgroundColor: 'var(--err-bg)',
              borderColor: 'var(--err-border)',
            }}
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--err-text)]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-bold text-[var(--ink-primary)]">
                  Unable to fetch recommendations
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="btn-secondary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {!loading && !error && result && (
          <div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cyan-ink)]">
                  Recommended For Your Task
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  Top {result.recommendations.length} AI tools matched
                </h2>
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                  For: <span className="font-medium text-[var(--ink-primary)]">&ldquo;{result.task}&rdquo;</span>
                </p>
                {result.detected_intents && result.detected_intents.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[var(--ink-muted)]">Detected focus:</span>
                    {result.detected_intents.map((intent) => (
                      <span
                        key={intent}
                        className="rounded-full border border-[var(--border-violet)]/40 bg-[var(--violet-soft)]/50 px-2.5 py-0.5 text-xs font-medium text-[var(--violet-bright)]"
                      >
                        {intent}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {result.workflow.length >= 2 && (
                  <a
                    href="#workflows"
                    className="btn-secondary inline-flex items-center justify-center rounded-xl px-4 text-sm no-underline"
                  >
                    See Workflow
                  </a>
                )}
                <button
                  type="button"
                  onClick={onReset}
                  className="btn-ghost inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {result.recommendations.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {result.recommendations.map((rec, index) => (
                  <ToolCard
                    key={rec.tool.slug}
                    tool={rec.tool}
                    rank={index + 1}
                    matchScore={rec.match_score}
                    roleLabel={rec.role_label}
                    whySuitable={rec.why_suitable}
                    onViewGuide={() => onViewGuide(rec)}
                  />
                ))}
              </div>
            ) : (
              <div className="glass-card mt-8 p-8 text-center">
                <p className="text-base font-semibold text-[var(--ink-primary)]">
                  No matching tools were found for that query.
                </p>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Try describing the deliverable more broadly or relaxing the signup/local preference.
                </p>
              </div>
            )}

            {result.alternatives && result.alternatives.length > 0 && (
              <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[#060913]/60 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Worth considering as alternatives
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {result.alternatives.map((alt) => (
                    <div
                      key={alt.slug}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3.5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-[var(--ink-primary)]">
                            {alt.name}
                          </p>
                          <span className="shrink-0 rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] text-[var(--ink-secondary)]">
                            {alt.pricing_model}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          {alt.subcategory || alt.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewAlternativeGuide(alt)}
                          className="btn-secondary flex-1 min-h-9 rounded-lg px-2.5 text-xs"
                        >
                          View Guide
                        </button>
                        <a
                          href={alt.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${alt.name}`}
                          className="btn-ghost inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-6 text-xs text-[var(--ink-muted)]">{result.disclaimer}</p>
          </div>
        )}
      </div>
    </section>
  );
}
