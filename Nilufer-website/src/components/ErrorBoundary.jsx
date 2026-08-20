import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="checkout checkout-page" style={{ padding: "20vh 8vw" }}>
          <p className="eyebrow">NİLÜFER</p>
          <h1>Something paused.</h1>
          <p className="lead">Refresh the page, or return home and try again.</p>
          <a className="button" href="/">
            Return home
          </a>
        </main>
      );
    }

    return this.props.children;
  }
}
