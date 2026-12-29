import { useId, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Loader2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { RecommendRequest } from '../types';

export const SUGGESTED_TASKS = [
  'Create a presentation',
  'Analyze data',
  'Build a website',
  'Study for exams',
  'Create content',
];

interface HeroTaskSectionProps {
  task: string;
  constraints: string;
  preferLocal: boolean;
  noSignupOnly: boolean;
  loading: boolean;
  onTaskChange: (value: string) => void;
  onConstraintsChange: (value: string) => void;
  onPreferLocalChange: (checked: boolean) => void;
  onNoSignupOnlyChange: (checked: boolean) => void;
  onSubmit: (payload: RecommendRequest) => void;
  onSelectSuggestion: (suggestion: string) => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
}

export function HeroTaskSection({
  task,
  constraints,
  preferLocal,
  noSignupOnly,
  loading,
  onTaskChange,
  onConstraintsChange,
  onPreferLocalChange,
  onNoSignupOnlyChange,
  onSubmit,
  onSelectSuggestion,
  inputRef,
}: HeroTaskSectionProps) {
  const errorId = useId();
  const helpId = useId();
  const optionsPanelId = useId();

  const [showOptions, setShowOptions] = useState(false);
  const [touched, setTouched] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeFiltersCount =
    (constraints.trim() ? 1 : 0) + (preferLocal ? 1 : 0) + (noSignupOnly ? 1 : 0);

  function validate(value: string): string | null {
    if (value.trim().length < 3) {
      return 'Tell us a little more about what you want to achieve (at least 3 characters).';
    }
    return null;
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    const err = validate(task);
    if (err) {
      setValidationError(err);
      inputRef.current?.focus();
      return;
    }
    setValidationError(null);
    onSubmit({
      task: task.trim(),
      constraints: constraints.trim(),
      prefer_local: preferLocal,
      no_signup_only: noSignupOnly,
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <section
      id="home"
      className="nova-hero-bg overflow-x-clip border-b border-[var(--border-subtle)] px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-18 lg:px-8 lg:pt-22"
    >
      <div className="nova-grid-overlay pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative mx-auto max-w-4xl text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--border-violet)] bg-[var(--violet-soft)] px-4 py-1.5 text-xs font-semibold tracking-wide text-[var(--violet-bright)]">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" aria-hidden="true" />
          <span>Task-to-Tool AI Discovery</span>
        </div>

        <h1
          id="hero-heading"
          tabIndex={-1}
          className="mt-6 text-4xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-6xl lg:text-7xl"
          style={{ lineHeight: 1.05 }}
        >
          <span className="nova-gradient-text">Find. Use. Achieve.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-2xl text-base text-[var(--ink-secondary)] sm:text-lg">
          Describe what you want to accomplish. AI Nova recommends the best 2–3 curated AI tools,
          copy-ready prompts, step-by-step guidance, and practical multi-tool workflows.
        </p>

        {/* Primary Hybrid Task Composer */}
        <form
          onSubmit={handleFormSubmit}
          noValidate
          aria-label="Find suitable AI tools for your task"
          className="composer-shell mx-auto mt-9 max-w-3xl p-4 text-left sm:p-5"
        >
          <label
            htmlFor="nova-task-input"
            className="block text-sm font-semibold text-[var(--ink-primary)]"
          >
            What do you want to achieve?
          </label>
          <p id={helpId} className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Describe your goal naturally—add format, deadline, or privacy needs if they matter.
          </p>

          <textarea
            ref={inputRef}
            id="nova-task-input"
            name="task"
            required
            minLength={3}
            maxLength={600}
            rows={3}
            value={task}
            onChange={(event) => {
              const next = event.target.value;
              onTaskChange(next);
              if (validationError) {
                setValidationError(validate(next));
              }
            }}
            onBlur={() => {
              if (touched || task.trim().length > 0) {
                setTouched(true);
                setValidationError(validate(task));
              }
            }}
            onKeyDown={handleKeyDown}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? `${helpId} ${errorId}` : helpId}
            placeholder="e.g., Turn my lecture PDFs into a structured exam study guide without paying for a subscription..."
            className="mt-3 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[#060913]/85 px-4 py-3 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80 focus:border-[var(--violet)]"
          />

          {validationError && (
            <p
              id={errorId}
              role="alert"
              className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--err-text)]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{validationError}</span>
            </p>
          )}

          {/* Optional Constraints & Preferences */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-expanded={showOptions}
              aria-controls={optionsPanelId}
              className="btn-ghost inline-flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-[var(--ink-secondary)] sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--violet-bright)]" aria-hidden="true" />
              <span>
                Preferences &amp; constraints
                {activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showOptions ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm sm:w-auto sm:text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Finding Tools…</span>
                </>
              ) : (
                <>
                  <span>Find My Tools</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {showOptions && (
            <div
              id={optionsPanelId}
              className="mt-4 space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[#060913]/70 p-4"
            >
              <div>
                <label
                  htmlFor="nova-constraints-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]"
                >
                  Constraints (optional)
                </label>
                <input
                  id="nova-constraints-input"
                  name="constraints"
                  type="text"
                  maxLength={400}
                  value={constraints}
                  onChange={(event) => onConstraintsChange(event.target.value)}
                  placeholder="e.g., beginner-friendly, Windows laptop, privacy-sensitive data, due tomorrow"
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[#0b1020] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/80"
                />
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-6">
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-[var(--ink-secondary)]">
                  <input
                    id="prefer-local-checkbox"
                    type="checkbox"
                    checked={preferLocal}
                    onChange={(event) => onPreferLocalChange(event.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>Prioritize local / open-source tools</span>
                </label>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-[var(--ink-secondary)]">
                  <input
                    id="no-signup-checkbox"
                    type="checkbox"
                    checked={noSignupOnly}
                    onChange={(event) => onNoSignupOnlyChange(event.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>Prefer no mandatory signup</span>
                </label>
              </div>
            </div>
          )}
        </form>

        {/* Suggested Task Chips */}
        <div
          className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-2"
          role="group"
          aria-label="Suggested tasks"
        >
          <span className="mr-1 text-xs font-medium text-[var(--ink-muted)]">Try:</span>
          {SUGGESTED_TASKS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                setValidationError(null);
                onSelectSuggestion(suggestion);
              }}
              className="min-h-9 cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-all hover:border-[var(--border-violet)] hover:bg-[var(--violet-soft)] hover:text-[var(--ink-primary)] sm:text-sm"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <p className="mt-5 text-xs text-[var(--ink-muted)]">
          Matches are generated transparently from AI Nova&apos;s curated catalog using local
          rule-based scoring—no paid APIs required. Always verify current free-tier limits on each
          tool&apos;s official website.
        </p>
      </div>
    </section>
  );
}
