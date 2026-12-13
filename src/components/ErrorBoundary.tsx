import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while syncing your BlueVault wallet.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        readable = parsed.error.includes('permission')
          ? 'Please sign in with your verified Google account to continue.'
          : parsed.error;
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  override componentDidCatch(error: Error) {
    console.error('BlueVault ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen blue-glass-canvas flex items-center justify-center p-6">
          <div className="glass-panel rounded-3xl max-w-md w-full p-7 text-center">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-300/25 flex items-center justify-center mx-auto mb-4 text-sky-300">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-white mb-2">
              Unable to load BlueVault
            </h1>
            <p className="text-sm text-sky-100/75 leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="watch-ads-cta w-full h-12 rounded-2xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
