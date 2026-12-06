import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center min-h-[45vh] p-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center mb-4">
            <span className="material-symbols-outlined text-2xl">warning</span>
          </div>
          <h2 className="font-display text-xl font-bold text-white mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mb-5">
            {this.props.message || "We encountered an unexpected rendering error."}
          </p>
          {import.meta.env.DEV && this.state.error && (
            <pre className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl p-3 max-w-lg overflow-auto mb-4 text-left">
              {this.state.error.toString()}
            </pre>
          )}
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-[#09090d] font-bold text-sm transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
