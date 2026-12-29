import { useEffect, useState } from 'react';
import { AlertCircle, Compass, RefreshCw, Search, X } from 'lucide-react';
import { fetchTools } from '../api';
import type { CategoryCount, ToolSummary } from '../types';
import { ToolCard } from './ToolCard';

interface ExploreToolsProps {
  categories: CategoryCount[];
  initialTools: ToolSummary[];
  initialLoading: boolean;
  initialError: string | null;
  onRetryInitial: () => void;
  onViewGuide: (tool: ToolSummary) => void;
}

export function ExploreTools({
  categories,
  initialTools,
  initialLoading,
  initialError,
  onRetryInitial,
  onViewGuide,
}: ExploreToolsProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPricing, setSelectedPricing] = useState('All');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [localOnly, setLocalOnly] = useState(false);

  const [tools, setTools] = useState<ToolSummary[]>(initialTools);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState<string | null>(initialError);

  const isDefaultFilter =
    selectedCategory === 'All' &&
    selectedPricing === 'All' &&
    !debouncedQuery &&
    !localOnly;

  // Keep local state in sync when initial catalog finishes loading or refreshes.
  useEffect(() => {
    if (isDefaultFilter) {
      setTools(initialTools);
      setLoading(initialLoading);
      setError(initialError);
    }
  }, [initialTools, initialLoading, initialError, isDefaultFilter]);

  // Debounce search so backend /api/tools queries feel crisp without spamming requests.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Query the real backend endpoint when filters/search are active.
  useEffect(() => {
    if (isDefaultFilter) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchTools({
      category: selectedCategory,
      localOnly,
      pricing: selectedPricing,
      query: debouncedQuery,
    })
      .then((data) => {
        if (!cancelled) {
          setTools(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to search tools right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, selectedPricing, localOnly, debouncedQuery, isDefaultFilter]);

  function resetFilters() {
    setSelectedCategory('All');
    setSelectedPricing('All');
    setQuery('');
    setDebouncedQuery('');
    setLocalOnly(false);
  }

  return (
    <section
      id="explore"
      className="border-b border-[var(--border-subtle)] bg-[#080c1a] px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--cyan-ink)]">
              <Compass className="h-4 w-4 text-[var(--violet-bright)]" aria-hidden="true" />
              <span>Explore Tools</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Curated free-tier &amp; open-source AI tools
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)] sm:text-base">
              Search by tool name, use case, or keyword—or filter by category and offline support.
            </p>
          </div>
          <p className="text-sm font-medium text-[var(--ink-muted)]" role="status">
            {loading
              ? 'Updating catalog…'
              : `${tools.length} tool${tools.length === 1 ? '' : 's'} shown`}
          </p>
        </div>

        {/* Search & Filter Bar */}
        <search className="glass-card mt-8 p-4 sm:p-5">
          <form
            onSubmit={(event) => event.preventDefault()}
            className="flex flex-col gap-3 lg:flex-row lg:items-center"
          >
            <div className="relative flex-1">
              <label htmlFor="explore-search-input" className="visually-hidden">
                Search curated AI tools
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                id="explore-search-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tools, tasks, or keywords (e.g., PDF, slides, offline, code)…"
                className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[#060913]/85 py-2 pl-10 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="btn-ghost absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg p-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <label className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-secondary)]">
              <span className="visually-hidden">Filter by pricing</span>
              <select
                value={selectedPricing}
                onChange={(event) => setSelectedPricing(event.target.value)}
                aria-label="Filter by pricing model"
                className="bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="All" className="bg-[#0b1020]">All pricing</option>
                <option value="Free" className="bg-[#0b1020]">Free</option>
                <option value="Freemium" className="bg-[#0b1020]">Freemium</option>
                <option value="Free & Open Source" className="bg-[#0b1020]">Free &amp; Open Source</option>
                <option value="Paid" className="bg-[#0b1020]">Paid</option>
              </select>
            </label>

            <label className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-cyan)]">
              <input
                type="checkbox"
                checked={localOnly}
                onChange={(event) => setLocalOnly(event.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Local / offline only</span>
            </label>
          </form>

          <div
            className="mt-4 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter tools by category"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === 'All'}
              onClick={() => setSelectedCategory('All')}
              className="min-h-9 cursor-pointer rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors"
              style={
                selectedCategory === 'All'
                  ? {
                      backgroundColor: 'var(--violet-strong)',
                      borderColor: 'rgba(196, 181, 253, 0.5)',
                      color: '#ffffff',
                    }
                  : {
                      backgroundColor: 'rgba(148, 163, 184, 0.06)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              All ({initialTools.length})
            </button>

            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat.name)}
                  className="min-h-9 cursor-pointer rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--violet-strong)',
                          borderColor: 'rgba(196, 181, 253, 0.5)',
                          color: '#ffffff',
                        }
                      : {
                          backgroundColor: 'rgba(148, 163, 184, 0.06)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  {cat.name} ({cat.count})
                </button>
              );
            })}
          </div>
        </search>

        {/* States */}
        {error && (
          <div
            role="alert"
            className="glass-card mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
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
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Could not load tools
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {error}. Ensure the AI Nova backend is running locally.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => (isDefaultFilter ? onRetryInitial() : resetFilters())}
              className="btn-secondary inline-flex shrink-0 items-center gap-2 rounded-xl px-4 text-sm"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{isDefaultFilter ? 'Retry' : 'Reset Filters'}</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="glass-card flex h-64 flex-col gap-3 p-6"
                aria-hidden="true"
              >
                <div className="nova-skeleton h-4 w-28 rounded-full" />
                <div className="nova-skeleton h-6 w-40 rounded-lg" />
                <div className="nova-skeleton h-14 w-full rounded-lg" />
                <div className="mt-auto nova-skeleton h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : tools.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <ToolCard
                key={tool.slug}
                tool={tool}
                onViewGuide={() => onViewGuide(tool)}
              />
            ))}
          </div>
        ) : !error ? (
          <div className="glass-card mt-8 p-10 text-center">
            <p className="text-base font-semibold text-[var(--ink-primary)]">
              No tools match your current filters.
            </p>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Try a broader keyword, choose another category, or turn off the offline-only filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-secondary mt-5 rounded-xl px-5 text-sm"
            >
              Reset Filters
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
