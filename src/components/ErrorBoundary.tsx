import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Erro inesperado no aplicativo.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      let friendlyDetail = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; path?: string };
        if (parsed.error) {
          friendlyDetail = parsed.path
            ? `${parsed.error} (${parsed.path})`
            : parsed.error;
        }
      } catch {
        // Not a JSON FirestoreErrorInfo string
      }

      return (
        <div className="min-h-screen bg-bg text-ink flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-danger/40 bg-surface p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-danger">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="font-display text-lg font-bold">
                Ops! Ocorreu um erro de execução
              </h1>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed break-words">
              {friendlyDetail}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-10 rounded-xl bg-primary text-on-primary text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recarregar PharmaSim</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
