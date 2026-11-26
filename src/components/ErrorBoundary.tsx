import React from 'react';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while synchronizing your storefront session.';
      if (this.state.message.includes('Quota exceeded')) {
        friendlyMessage =
          'Daily Firestore quota reached. Please try again tomorrow or upgrade your Firebase Spark plan.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage =
          'Permission check prevented this database action. Please sign in with a verified Google account.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-[#121211] px-6 py-12">
          <div className="max-w-md w-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1B19] p-8 rounded-lg">
            <p className="text-xs uppercase tracking-[0.18em] text-[#9E3A2B] dark:text-[#D46A57] mb-3">
              AURA COLLECTIVE STORE
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#171614] dark:text-[#F2EFE9] mb-3">
              Session Interrupted
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed mb-6">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 text-sm font-medium bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] rounded-md hover:opacity-90 transition-opacity"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
