import { GitBranch, ListChecks, MessageSquareText, Sparkles } from 'lucide-react';

const BENEFITS = [
  {
    icon: Sparkles,
    title: 'Smart Recommendations',
    description:
      'Matches your task and constraints to the top 2–3 curated tools with clear explanations—no endless directories.',
  },
  {
    icon: MessageSquareText,
    title: 'Personalized Prompts',
    description:
      'Generates ready-to-paste prompts shaped around your goal and constraints so you start strong immediately.',
  },
  {
    icon: ListChecks,
    title: 'Step-by-Step Guidance',
    description:
      'Every tool guide covers prerequisites, numbered usage steps, strengths, and honest free-tier reminders.',
  },
  {
    icon: GitBranch,
    title: 'Multi-Tool Workflows',
    description:
      'Combines complementary tools into a clear sequence with practical manual handoffs between stages.',
  },
];

const HOW_STEPS = [
  {
    number: '01',
    title: 'Describe your task',
    description: 'Type what you want to create, study, build, or analyze—and add any constraints.',
  },
  {
    number: '02',
    title: 'Discover matched tools',
    description: 'Review 2–3 suitable options with honest match reasons, pricing labels, and links.',
  },
  {
    number: '03',
    title: 'Follow the guide & achieve',
    description: 'Copy tailored prompts, follow numbered steps, and move cleanly across tools.',
  },
];

export function BenefitsAndAbout() {
  return (
    <section
      id="about"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        {/* Core Benefits */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--violet-bright)]">
            Why AI Nova
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            From uncertain idea to clear execution
          </h2>
          <p className="mt-2.5 text-sm text-[var(--ink-secondary)] sm:text-base">
            Built to turn AI tool overload into a focused, step-by-step plan tailored to your goal.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="glass-card glass-card-hover p-5 sm:p-6">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-violet)]/45 bg-[var(--violet-soft)] text-[var(--violet-bright)]"
                aria-hidden="true"
              >
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-[var(--ink-primary)]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {description}
              </p>
            </div>
          ))}
        </div>

        {/* Concise How It Works */}
        <div className="glass-card mt-12 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cyan-ink)]">
                How It Works
              </p>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
                Three steps from task to finished outcome
              </h2>
            </div>
            <p className="max-w-md text-xs text-[var(--ink-muted)] sm:text-right">
              Currently powered by transparent rule-based matching over a curated local catalog—no
              paid APIs or black-box claims.
            </p>
          </div>

          <ol className="mt-8 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-3">
            {HOW_STEPS.map((step) => (
              <li
                key={step.number}
                className="flex flex-col border-t border-[var(--border-violet)]/40 pt-4"
              >
                <span className="text-xs font-bold tracking-widest text-[var(--cyan)]">
                  {step.number}
                </span>
                <h3 className="mt-2 text-base font-bold text-[var(--ink-primary)]">{step.title}</h3>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
