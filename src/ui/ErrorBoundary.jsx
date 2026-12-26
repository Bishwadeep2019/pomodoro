import { Component } from 'react';

/** Keeps a crash inside one page, so the timer and the navigation go on working. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="page">
        <section className="ui-card u-col u-gap-3 u-start">
          <h1 className="ui-card__title">This page ran into a problem</h1>
          <p className="u-soft">Your data is safe and the timer is still running. Reloading usually fixes it.</p>
          <button type="button" className="ui-btn ui-btn--primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </section>
      </main>
    );
  }
}
