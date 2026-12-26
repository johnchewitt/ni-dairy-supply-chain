import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';
import { EmptyState, ErrorState, LoadingState } from './States';

describe('shared states', () => {
  it('announces loading and errors to assistive technology', () => {
    expect(renderToStaticMarkup(<LoadingState label="Loading farms" />)).toContain('role="status"');
    expect(renderToStaticMarkup(<ErrorState title="No data" cause="404" />)).toContain('role="alert"');
  });

  it('offers Retry only when there is something to retry', () => {
    expect(renderToStaticMarkup(<ErrorState title="t" cause="c" />)).not.toContain('Retry');
    expect(renderToStaticMarkup(<ErrorState title="t" cause="c" onRetry={() => {}} />)).toContain('Retry');
  });

  it('explains why a panel is empty', () => {
    expect(renderToStaticMarkup(<EmptyState title="Nothing yet">Arrives in Stage 3.</EmptyState>)).toContain('Stage 3');
  });

  it('turns a thrown error into an error state', () => {
    expect(ErrorBoundary.getDerivedStateFromError(new Error('boom')).error?.message).toBe('boom');
  });
});
