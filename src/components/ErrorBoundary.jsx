import React from 'react';

/**
 * React error boundary to prevent full extension UI crashes.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  /**
   * Updates boundary state when a child throws.
   * @returns {{hasError: boolean}}
   */
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  /**
   * Captures error details for fallback rendering.
   * @param {Error} error
   */
  componentDidCatch(error) {
    this.setState({ message: error?.message || 'Unknown render error.' });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed bottom-6 right-6 z-[1000001] w-[min(92vw,460px)] rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 shadow-xl">
          <h2 className="text-sm font-semibold">RepoLens crashed while rendering.</h2>
          <p className="mt-2 text-xs">Please reload the page and reopen RepoLens.</p>
          {this.state.message ? <p className="mt-2 text-xs opacity-80">{this.state.message}</p> : null}
        </div>
      );
    }

    return this.props.children;
  }
}
