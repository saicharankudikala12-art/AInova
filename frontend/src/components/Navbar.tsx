import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Explore Tools', href: '#explore' },
  { label: 'Workflows', href: '#workflows' },
  { label: 'About', href: '#about' },
];

export function Navbar() {
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Light-dismiss fallback for browsers without <dialog closedby="any"> (e.g. Safari)
  useEffect(() => {
    const dialog = drawerRef.current;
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

  function openDrawer() {
    const dialog = drawerRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setDrawerOpen(true);
  }

  function closeDrawer() {
    drawerRef.current?.close();
  }

  function handleFocusTaskInput() {
    closeDrawer();
    window.setTimeout(() => {
      document.getElementById('nova-task-input')?.focus();
    }, 60);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[#060913]/82 backdrop-blur-xl">
      <a
        href="#hero-heading"
        className="visually-hidden fixed left-4 top-4 z-50 rounded-lg bg-[var(--violet-strong)] px-4 py-2 text-sm font-semibold text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#home"
          className="inline-flex min-h-11 items-center gap-2.5 rounded-xl text-[var(--ink-primary)] no-underline"
        >
          <BrandMark className="h-9 w-9 shrink-0" />
          <span className="text-lg font-bold tracking-tight">
            AI <span className="text-[var(--violet-bright)]">Nova</span>
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:block">
          <ul className="m-0 flex list-none items-center gap-1 p-0">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-medium text-[var(--ink-secondary)] no-underline transition-colors hover:bg-[var(--bg-subtle-hover)] hover:text-[var(--ink-primary)]"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#home"
            onClick={handleFocusTaskInput}
            className="btn-primary hidden items-center justify-center rounded-xl px-4 text-sm no-underline sm:inline-flex"
          >
            Find Tools
          </a>

          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="btn-secondary inline-flex h-11 w-11 min-h-11 items-center justify-center rounded-xl p-0 md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Mobile navigation"
        className="nova-drawer"
        onClose={() => setDrawerOpen(false)}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div className="flex h-full flex-col p-5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <div className="inline-flex items-center gap-2.5">
              <BrandMark className="h-8 w-8 shrink-0" />
              <span className="text-base font-bold tracking-tight text-[var(--ink-primary)]">
                AI <span className="text-[var(--violet-bright)]">Nova</span>
              </span>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
              autoFocus
              className="btn-ghost inline-flex h-10 w-10 items-center justify-center rounded-lg p-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile links" className="mt-5 flex-1">
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={closeDrawer}
                    className="flex min-h-12 items-center rounded-xl px-3.5 text-base font-medium text-[var(--ink-secondary)] no-underline transition-colors hover:bg-[var(--violet-soft)] hover:text-[var(--ink-primary)]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <a
              href="#home"
              onClick={handleFocusTaskInput}
              className="btn-primary flex w-full items-center justify-center rounded-xl px-4 text-sm no-underline"
            >
              Describe Your Task
            </a>
          </div>
        </div>
      </dialog>
    </header>
  );
}
