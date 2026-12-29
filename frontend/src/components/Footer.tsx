import { BrandMark } from './BrandMark';

export function Footer() {
  return (
    <footer className="bg-[#050710] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 text-[var(--ink-primary)] no-underline"
            >
              <BrandMark className="h-8 w-8 shrink-0" />
              <span className="text-base font-bold tracking-tight">
                AI <span className="text-[var(--violet-bright)]">Nova</span>
              </span>
            </a>
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">
              Find. Use. Achieve. Guided task-to-tool discovery built around honest, accessible AI
              workflows.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-sm">
              <li>
                <a
                  href="#home"
                  className="text-[var(--ink-secondary)] no-underline transition-colors hover:text-[var(--ink-primary)]"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#explore"
                  className="text-[var(--ink-secondary)] no-underline transition-colors hover:text-[var(--ink-primary)]"
                >
                  Explore Tools
                </a>
              </li>
              <li>
                <a
                  href="#workflows"
                  className="text-[var(--ink-secondary)] no-underline transition-colors hover:text-[var(--ink-primary)]"
                >
                  Workflows
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="text-[var(--ink-secondary)] no-underline transition-colors hover:text-[var(--ink-primary)]"
                >
                  About
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>Curated AI task-to-tool discovery platform.</p>
          <p>
            Free-tier terms and pricing change frequently—always verify current limits on each
            tool&apos;s official website.
          </p>
        </div>
      </div>
    </footer>
  );
}
