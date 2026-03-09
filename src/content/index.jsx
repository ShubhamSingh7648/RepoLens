import React from 'react';
import { createRoot } from 'react-dom/client';
import ErrorBoundary from '../components/ErrorBoundary';
import RepoLens from './RepoLens';
import '../index.css';

/**
 * Returns true if the current page URL matches a GitHub repository path.
 * @returns {boolean}
 */
export function isRepoPage() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts.length >= 2;
}

if (isRepoPage()) {
  const container = document.createElement('div');
  container.id = 'repolens-root';
  document.body.appendChild(container);
  createRoot(container).render(
    <ErrorBoundary>
      <RepoLens />
    </ErrorBoundary>
  );
}
