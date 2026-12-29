import { BookOpen, Cpu, ExternalLink, Sparkles, Terminal, UserCheck } from 'lucide-react';
import type { ToolSummary } from '../types';

interface ToolCardProps {
  tool: ToolSummary;
  onViewGuide: () => void;
  /** Optional recommendation metadata when rendered inside Task Discovery results. */
  rank?: number;
  matchScore?: number;
  roleLabel?: string;
  whySuitable?: string;
}

export function ToolCard({
  tool,
  onViewGuide,
  rank,
  matchScore,
  roleLabel,
  whySuitable,
}: ToolCardProps) {
  const isOpenSource = tool.pricing_model === 'Free & Open Source';
  const isFree = tool.pricing_model === 'Free';
  const isPaid = tool.pricing_model === 'Paid';
  const hasWebApp = tool.has_web_interface !== false;

  return (
    <article className="glass-card glass-card-hover flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {typeof rank === 'number' && (
              <span className="inline-flex items-center rounded-md border border-[var(--border-violet)] bg-[var(--violet-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--violet-bright)]">
                #{rank} Pick
              </span>
            )}
            <span className="text-xs font-medium text-[var(--cyan-ink)]">
              {roleLabel || tool.subcategory || tool.category}
            </span>
          </div>
          <h3 className="mt-2 text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            {tool.name}
          </h3>
          <p className="text-xs text-[var(--ink-muted)]">by {tool.vendor}</p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {typeof matchScore === 'number' && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--ok-bg)',
                borderColor: 'var(--ok-border)',
                color: 'var(--ok-text)',
              }}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {matchScore}% match
            </span>
          )}
          <span
            className="rounded-full border px-2.5 py-0.5 text-xs font-medium"
            style={
              isFree
                ? {
                    backgroundColor: 'var(--ok-bg)',
                    borderColor: 'var(--ok-border)',
                    color: 'var(--ok-text)',
                  }
                : isOpenSource
                  ? {
                      backgroundColor: 'var(--cyan-soft)',
                      borderColor: 'var(--border-cyan)',
                      color: 'var(--cyan-ink)',
                    }
                  : isPaid
                    ? {
                        backgroundColor: 'var(--warn-bg)',
                        borderColor: 'var(--warn-border)',
                        color: 'var(--warn-text)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--ink-secondary)',
                      }
            }
          >
            {tool.pricing_model}
          </span>
        </div>
      </div>

      <p className="mt-3.5 text-sm leading-relaxed text-[var(--ink-secondary)]">{tool.tagline}</p>

      {whySuitable && (
        <div className="mt-4 rounded-xl border border-[var(--border-violet)]/45 bg-[var(--violet-soft)]/55 p-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--violet-bright)]">
            Why it matches
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-primary)]">{whySuitable}</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        {!hasWebApp && (
          <span
            className="inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium"
            style={{
              backgroundColor: 'var(--warn-bg)',
              borderColor: 'var(--warn-border)',
              color: 'var(--warn-text)',
            }}
          >
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            Local / CLI (no web app)
          </span>
        )}
        {tool.runs_locally && (
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-cyan)]/40 bg-[var(--cyan-soft)] px-2 py-1 font-medium text-[var(--cyan-ink)]">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            Runs locally
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 text-[var(--ink-secondary)]">
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {tool.requires_signup ? 'Account required' : 'No mandatory signup'}
        </span>
      </div>

      {!whySuitable && tool.best_for.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tool.best_for.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs text-[var(--ink-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto grid grid-cols-1 gap-2.5 pt-5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onViewGuide}
          className="btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm"
        >
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>View Guide</span>
        </button>

        <a
          href={tool.official_url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm no-underline"
        >
          <span>{hasWebApp ? 'Official Site' : 'Product Info'}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
