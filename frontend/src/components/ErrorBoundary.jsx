import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-gutter-lg">
          <div className="max-w-lg w-full bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md text-center">
            <h1 className="font-headline text-headline-md text-on-surface">
              Something went wrong
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {this.state.message}
            </p>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-primary text-on-primary font-body text-label-lg"
              >
                Reload TruthLens
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
