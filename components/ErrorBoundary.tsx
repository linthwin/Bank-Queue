'use client';

import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BQMS ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-light-surface p-gutter-xl">
          <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col items-center text-center gap-gutter-md">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container">
              <AlertTriangle className="w-6 h-6" />
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Something went wrong
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-gutter-lg py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
