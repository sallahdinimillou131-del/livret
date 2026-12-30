import React from 'react';
import { LivretSymbol } from './brand/LivretLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Livret ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-[#F6F7F6] livret-ledger-grid flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#DFE3DF] rounded-2xl p-6 text-center space-y-4 shadow-sm">
          <div className="flex justify-center">
            <LivretSymbol size={40} variant="primary" title="Livret" />
          </div>
          <h1 className="font-display text-xl font-medium text-[#111A18]">
            Something went wrong
          </h1>
          <p className="text-sm text-[#43514D] leading-relaxed">
            The application encountered a technical issue. Your saved cloud records were not modified.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 py-2.5 bg-[#16423C] hover:bg-[#0E2F2B] text-white text-sm font-medium rounded-xl transition-colors cursor-pointer"
          >
            Reload application
          </button>
        </div>
      </div>
    );
  }
}
