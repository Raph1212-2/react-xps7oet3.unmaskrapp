import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('App crashed:', error, info); }
  render() {
    if (this.state.error) {
      const dev = process.env.NODE_ENV !== 'production';
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#fafaf8', color: '#0e0e0e', fontFamily: "'DM Sans', Arial, sans-serif", textAlign: 'center' }}>
          <div style={{ maxWidth: 360 }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 10 }}>Something went wrong</h1>
            <p style={{ color: '#555', lineHeight: 1.6, marginBottom: 22 }}>
              Unmaskr hit a problem. Reloading usually fixes it. If it keeps happening, email support@unmaskr.site.
            </p>
            <button onClick={() => window.location.reload()} style={{ background: '#0e0e0e', color: '#fff', border: 0, borderRadius: 50, padding: '14px 30px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer' }}>
              Reload
            </button>
            {dev && (
              <pre style={{ marginTop: 24, textAlign: 'left', whiteSpace: 'pre-wrap', fontSize: 12, color: '#ef4444' }}>
                {this.state.error.message || String(this.state.error)}
                {'\n\n'}
                {this.state.error.stack}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
const root = createRoot(rootElement);

root.render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
