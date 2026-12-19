import { AlertTriangle,RefreshCw,ShieldAlert,Trash2 } from 'lucide-react';
import { Component,ErrorInfo,ReactNode } from 'react';

export function isChunkLoadError(error: Error | null): boolean {
  if (!error) return false;
  const text = `${error.name} ${error.message}`;
  return /ChunkLoadError|Loading chunk \d+ failed|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
    text
  );
}

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  confirmReset: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    confirmReset: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error, errorInfo: null, confirmReset: false };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught BlurBubble Error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    if (!this.state.confirmReset) {
      this.setState({ confirmReset: true });
      return;
    }
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // Ignore storage access restrictions in private browsing modes
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const chunkError = isChunkLoadError(this.state.error);
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-mono"
        >
          <div className="max-w-xl w-full bg-slate-900 border border-red-500/40 rounded-2xl p-6 shadow-2xl space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                  BlurBubble Recovery Enclave
                </h1>
                <p className="text-xs text-red-400">
                  {chunkError
                    ? 'A newer version of BlurBubble is ready — reload to continue.'
                    : 'Runtime Exception Intercepted'}
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-red-400 font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{chunkError ? 'Module update detected:' : 'Error details:'}</span>
              </div>
              <pre className="text-[11px] text-slate-300 whitespace-pre-wrap break-all bg-black/40 p-3 rounded border border-slate-850">
                {this.state.error?.toString() || 'Unknown Runtime Error'}
              </pre>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="flex-1 px-4 py-2.5 bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{chunkError ? 'Load Latest Version' : 'Reload Application'}</span>
              </button>

              {!chunkError && (
                <button
                  type="button"
                  onClick={this.handleReset}
                  className={`px-4 py-2.5 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border ${
                    this.state.confirmReset
                      ? 'bg-red-500/20 hover:bg-red-500/30 text-red-200 border-red-500/60'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
                  }`}
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                  <span>
                    {this.state.confirmReset ? 'Confirm Clear Local Data' : 'Reset Local Cache'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
