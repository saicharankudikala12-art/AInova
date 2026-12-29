import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  Info,
  ListOrdered,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { RecommendedTool, ToolSummary } from '../types';
import {
  copyTextSafely,
  getOfficialHostname,
  getPrerequisites,
  getTipsAndLimitations,
} from '../utils/guidance';

export type GuideModalSelection =
  | { kind: 'recommendation'; data: RecommendedTool }
  | { kind: 'tool'; data: ToolSummary }
  | null;

interface ToolGuideModalProps {
  selection: GuideModalSelection;
  onClose: () => void;
  onRequestPersonalizedPrompt: (tool: ToolSummary) => void;
}

export function ToolGuideModal({
  selection,
  onClose,
  onRequestPersonalizedPrompt,
}: ToolGuideModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selection) {
      setCopyState('idle');
      if (!dialog.open) {
        dialog.showModal();
      }
      dialog.scrollTop = 0;
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selection]);

  // Light-dismiss fallback for browsers without <dialog closedby="any"> (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  async function handleCopy(prompt: string) {
    const ok = await copyTextSafely(prompt);
    setCopyState(ok ? 'copied' : 'failed');
    window.setTimeout(() => {
      setCopyState('idle');
    }, 2400);
  }

  const tool = selection?.data
    ? selection.kind === 'recommendation'
      ? selection.data.tool
      : selection.data
    : null;
  const rec = selection?.kind === 'recommendation' ? selection.data : null;
  const steps = rec ? rec.steps : tool?.usage_steps ?? [];
  const prerequisites = tool ? getPrerequisites(tool) : [];
  const tips = tool ? getTipsAndLimitations(tool) : [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="nova-dialog"
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {tool && (
        <div className="flex flex-col">
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-[#0b1020]/95 px-5 py-4 backdrop-blur-md sm:px-6 sm:py-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--cyan-ink)]">
                  {tool.category}
                </span>
                {rec && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--ok-bg)',
                      borderColor: 'var(--ok-border)',
                      color: 'var(--ok-text)',
                    }}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {rec.match_score}% match
                  </span>
                )}
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                  {tool.pricing_model}
                </span>
              </div>

              <h1
                id={titleId}
                className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
              >
                {tool.name}
              </h1>
              <p className="text-xs text-[var(--ink-muted)]">by {tool.vendor}</p>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close guide"
              autoFocus
              className="btn-ghost inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] p-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-6 px-5 py-6 sm:px-6">
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {tool.description}
            </p>

            {/* Quick metadata pills */}
            <div className="flex flex-wrap gap-2 text-xs">
              {tool.runs_locally && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-cyan)]/40 bg-[var(--cyan-soft)] px-2.5 py-1 font-medium text-[var(--cyan-ink)]">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  Runs locally / offline capable
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--ink-secondary)]">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {tool.requires_signup ? 'Free account required' : 'No mandatory signup'}
              </span>
            </div>

            {/* Why this tool is suitable */}
            {rec && (
              <section className="rounded-xl border border-[var(--border-violet)]/45 bg-[var(--violet-soft)]/50 p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--violet-bright)]">
                  Why this tool fits your task
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-primary)]">
                  {rec.why_suitable}
                </p>
              </section>
            )}

            {/* Personalized prompt or CTA */}
            {rec ? (
              <section className="rounded-xl border border-[var(--border-default)] bg-[#060913]/90 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--cyan-ink)]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Personalized prompt
                  </h2>
                  <button
                    type="button"
                    onClick={() => void handleCopy(rec.personalized_prompt)}
                    className="btn-secondary inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
                  >
                    {copyState === 'copied' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--ok-text)]" aria-hidden="true" />
                        <span>Copied to clipboard</span>
                      </>
                    ) : copyState === 'failed' ? (
                      <>
                        <AlertCircle className="h-3.5 w-3.5 text-[var(--err-text)]" aria-hidden="true" />
                        <span>Select text manually</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[#0d1224] p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] select-all">
                  {rec.personalized_prompt}
                </p>
                <p role="status" aria-live="polite" className="visually-hidden">
                  {copyState === 'copied'
                    ? 'Prompt copied to clipboard'
                    : copyState === 'failed'
                      ? 'Could not copy automatically. Select the prompt text manually.'
                      : ''}
                </p>
              </section>
            ) : (
              <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-violet)]/40 bg-[var(--violet-soft)]/35 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Want a tailored prompt for {tool.name}?
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Run a task in the finder to generate copy-ready prompt text matched to your goal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRequestPersonalizedPrompt(tool)}
                  className="btn-primary inline-flex shrink-0 items-center justify-center rounded-xl px-4 text-xs sm:text-sm"
                >
                  Create Prompt
                </button>
              </section>
            )}

            {/* Prerequisites */}
            <section>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Before you start
              </h2>
              <ul className="mt-2.5 space-y-2 p-0 list-none">
                {prerequisites.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cyan)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Step-by-step usage */}
            {steps.length > 0 && (
              <section>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                  <ListOrdered className="h-4 w-4 text-[var(--violet-bright)]" aria-hidden="true" />
                  Step-by-step instructions
                </h2>
                <ol className="mt-3 space-y-2.5 p-0 list-none">
                  {steps.map((step, idx) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[#060913]/60 p-3.5 text-sm text-[var(--ink-secondary)]"
                    >
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--violet-soft)] text-xs font-bold text-[var(--violet-bright)]">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Strengths & Best For */}
            {tool.strengths.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Key strengths</h2>
                <ul className="mt-2 grid grid-cols-1 gap-2 p-0 list-none sm:grid-cols-2">
                  {tool.strengths.map((strength) => (
                    <li
                      key={strength}
                      className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]"
                    >
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--violet-bright)]"
                        aria-hidden="true"
                      />
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Practical tips & limitations */}
            {(tips.length > 0 || (tool.limitations && tool.limitations.length > 0)) && (
              <section className="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)]/60 p-4">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--warn-text)]">
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Practical tips &amp; limitations
                </h2>
                <ul className="mt-2 space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--ink-secondary)] list-disc">
                  {(tool.limitations ?? []).map((lim) => (
                    <li key={lim}>{lim}</li>
                  ))}
                  {tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
                {tool.developer_url && (
                  <p className="mt-3 text-xs text-[var(--ink-muted)]">
                    Developer docs / source:{' '}
                    <a
                      href={tool.developer_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--cyan-ink)] underline underline-offset-2 hover:text-[var(--ink-primary)]"
                    >
                      {getOfficialHostname(tool.developer_url)}
                    </a>
                  </p>
                )}
              </section>
            )}
          </div>

          {/* Sticky footer */}
          <div className="sticky bottom-0 flex flex-col-reverse gap-2.5 border-t border-[var(--border-subtle)] bg-[#0b1020]/95 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="btn-ghost min-h-11 rounded-xl px-4 text-sm font-medium"
            >
              Close
            </button>

            <a
              href={tool.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 text-sm no-underline"
            >
              <span>
                {tool.has_web_interface === false
                  ? `Open ${tool.name} info`
                  : `Open ${tool.name}`}{' '}
                ({getOfficialHostname(tool.official_url)})
              </span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </dialog>
  );
}
