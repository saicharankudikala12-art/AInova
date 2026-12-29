import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, GitBranch, Handshake } from 'lucide-react';
import type { RecommendResponse, RecommendedTool } from '../types';

interface WorkflowViewProps {
  result: RecommendResponse | null;
  onViewGuide: (rec: RecommendedTool) => void;
  onQuickStart: (task: string) => void;
}

const GENERIC_STAGES = [
  {
    step: '01',
    title: 'Capture & Structure',
    description: 'Turn your raw brief, PDFs, or audio into a structured outline or clean notes.',
  },
  {
    step: '02',
    title: 'Draft & Verify',
    description: 'Copy your draft into a complementary tool to refine quality, check sources, or build.',
  },
  {
    step: '03',
    title: 'Polish & Deliver',
    description: 'Finalize slides, copy, or code and review before sharing your finished outcome.',
  },
];

export function WorkflowView({ result, onViewGuide, onQuickStart }: WorkflowViewProps) {
  const hasWorkflow = Boolean(result && result.workflow.length >= 2);

  return (
    <section
      id="workflows"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--violet-bright)]">
              <GitBranch className="h-4 w-4 text-[var(--cyan)]" aria-hidden="true" />
              <span>Multi-Tool Workflows</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              {hasWorkflow
                ? 'Your step-by-step tool sequence'
                : 'Combine the right tools in sequence'}
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)] sm:text-base">
              {hasWorkflow && result
                ? `Objective: "${result.task}". Follow each stage below and manually copy your output into the next tool—these services do not auto-sync with each other.`
                : 'When a single tool isn’t enough, AI Nova pairs 2–3 complementary tools with clear manual handoffs between each step.'}
            </p>
          </div>

          {hasWorkflow && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border-cyan)]/40 bg-[var(--cyan-soft)] px-3 py-1 text-xs font-medium text-[var(--cyan-ink)]">
              <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
              Manual handoffs between tools
            </span>
          )}
        </div>

        {hasWorkflow && result ? (
          <ol className="mt-10 grid list-none grid-cols-1 gap-5 p-0 lg:grid-cols-3 lg:gap-6">
            {result.workflow.map((step, index) => {
              const matchedRec = result.recommendations.find(
                (item) => item.tool.slug === step.tool_slug,
              );
              const nextStep = result.workflow[index + 1];

              return (
                <li key={step.step_number} className="relative flex flex-col">
                  <div className="glass-card glass-card-hover flex h-full flex-col p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--violet-strong)] to-[var(--cyan)] text-xs font-bold text-white shadow-sm">
                        0{step.step_number}
                      </span>
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        Step {step.step_number} of {result.workflow.length}
                      </span>
                    </div>

                    <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[var(--cyan-ink)]">
                      {step.role}
                    </p>
                    <h3 className="mt-1 text-xl font-bold tracking-tight text-[var(--ink-primary)]">
                      {step.tool_name}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {step.action}
                    </p>

                    {nextStep && (
                      <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[#060913]/75 px-3 py-2.5 text-xs text-[var(--ink-secondary)]">
                        <span className="font-semibold text-[var(--violet-bright)]">
                          Next handoff:
                        </span>{' '}
                        Copy your key output from {step.tool_name} and paste it into{' '}
                        <span className="font-medium text-[var(--ink-primary)]">
                          {nextStep.tool_name}
                        </span>
                        .
                      </div>
                    )}

                    {matchedRec && (
                      <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        <button
                          type="button"
                          onClick={() => onViewGuide(matchedRec)}
                          className="btn-secondary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm"
                        >
                          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Prompt &amp; Guide</span>
                        </button>
                        <a
                          href={matchedRec.tool.official_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${matchedRec.tool.name} official website`}
                          className="btn-ghost inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
                        >
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Visual connector between sequential steps */}
                  {nextStep && (
                    <>
                      <div
                        className="pointer-events-none mx-auto my-2 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-violet)] bg-[#0b1020] text-[var(--violet-bright)] lg:hidden"
                        aria-hidden="true"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </div>
                      <div
                        className="pointer-events-none absolute -right-5 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-violet)] bg-[#0b1020] text-[var(--cyan)] shadow-md lg:flex"
                        aria-hidden="true"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="glass-card mt-10 p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
              {GENERIC_STAGES.map((stage, idx) => (
                <div key={stage.step} className="relative">
                  <div className="h-full rounded-xl border border-dashed border-[var(--border-default)] bg-[#060913]/55 p-5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-violet)] bg-[var(--violet-soft)] text-xs font-bold text-[var(--violet-bright)]">
                      {stage.step}
                    </span>
                    <h3 className="mt-3 text-base font-bold text-[var(--ink-primary)]">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                      {stage.description}
                    </p>
                  </div>
                  {idx < GENERIC_STAGES.length - 1 && (
                    <ArrowRight
                      className="pointer-events-none absolute -right-5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-[var(--violet-bright)]/70 md:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
              <p className="text-sm text-[var(--ink-secondary)]">
                Describe any goal above to generate a custom connected workflow from real tools.
              </p>
              <button
                type="button"
                onClick={() => onQuickStart('Create a presentation')}
                className="btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 text-sm"
              >
                <span>Try &ldquo;Create a presentation&rdquo;</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
