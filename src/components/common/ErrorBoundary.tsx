import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, ArrowLeft, Terminal, Copy, Check, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
  sectionName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  copied: boolean;
}

export interface DiagnosticLog {
  timestamp: string;
  message: string;
  name?: string;
  stack?: string;
  componentStack?: string;
  section?: string;
  url: string;
  userAgent: string;
}

const ERROR_LOGS_STORAGE_KEY = 'cricsphere_diagnostic_logs_v1';

export function saveDiagnosticError(error: Error, info?: ErrorInfo, section?: string): DiagnosticLog {
  const log: DiagnosticLog = {
    timestamp: new Date().toISOString(),
    message: error?.message || 'Unknown runtime error',
    name: error?.name || 'Error',
    stack: error?.stack ? error.stack.slice(0, 1500) : undefined,
    componentStack: info?.componentStack ? info.componentStack.slice(0, 1500) : undefined,
    section: section || 'Global',
    url: typeof window !== 'undefined' ? window.location.href.split('?')[0] : '',
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
  };

  try {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      const existingStr = localStorage.getItem(ERROR_LOGS_STORAGE_KEY);
      const logs: DiagnosticLog[] = existingStr ? JSON.parse(existingStr) : [];
      logs.unshift(log);
      // Keep max 15 most recent diagnostic entries
      localStorage.setItem(ERROR_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 15)));
    }
  } catch {
    // Quota or localStorage error - fail silent
  }

  // Structured diagnostic notification (without sensitive auth credentials)
  console.warn('[CricSphere Diagnostic Crash Report]', {
    message: log.message,
    section: log.section,
    timestamp: log.timestamp,
  });

  return log;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      copied: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    saveDiagnosticError(error, errorInfo, this.props.sectionName || 'Application');
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, copied: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleReloadPage = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleReturnHome = () => {
    if (typeof window !== 'undefined') {
      // Clear query params and reload cleanly
      window.location.href = window.location.pathname;
    }
  };

  handleCopyDiagnostics = () => {
    const report = JSON.stringify(
      {
        error: this.state.error?.message,
        stack: this.state.error?.stack,
        componentStack: this.state.errorInfo?.componentStack,
        section: this.props.sectionName || 'App',
        time: new Date().toISOString(),
      },
      null,
      2
    );

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(report).then(() => {
        this.setState({ copied: true });
        setTimeout(() => this.setState({ copied: false }), 2500);
      });
    }
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4 selection:bg-emerald-500 selection:text-white">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            {/* Header Icon & Title */}
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex-shrink-0">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-400 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20">
                  Crash Shield Active
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {this.props.fallbackTitle || 'Display Interruption Recovered'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  CricSphere caught a rendering issue and safely prevented a blank screen. Your match and tournament data remain preserved in local storage.
                </p>
              </div>
            </div>

            {/* Error Message Snippet */}
            {this.state.error && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-rose-300/90 break-words flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{this.state.error.message || 'Unknown runtime error'}</span>
              </div>
            )}

            {/* Recovery Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={this.handleRetry}
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm transition active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Recover &amp; Retry View</span>
              </button>

              <button
                onClick={this.handleReturnHome}
                className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm border border-slate-700 transition active:scale-95 flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Match Center</span>
              </button>
            </div>

            {/* Diagnostic Details Accordion */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-1.5 text-[11px]">
                <Terminal className="w-3.5 h-3.5 text-slate-400" />
                <span>Context: {this.props.sectionName || 'Global Root'}</span>
              </div>
              <button
                onClick={this.handleCopyDiagnostics}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-medium text-[11px] transition"
                title="Copy error details for diagnostic review"
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Report Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-400" />
                    <span>Copy Diagnostic Report</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
