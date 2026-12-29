import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AI Nova runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6">
          <div className="glass-card max-w-md p-8 text-center">
            <AlertCircle
              className="mx-auto h-10 w-10 text-[var(--err-text)]"
              aria-hidden="true"
            />
            <h1 className="mt-4 text-xl font-bold text-[var(--ink-primary)]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              AI Nova encountered an unexpected interface error. Reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 text-sm"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
