import type { ReactNode } from 'react';

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="state" role="status">
      <calcite-loader label={label} inline />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ title, cause, onRetry }: { title: string; cause: string; onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <h3>{title}</h3>
      <p>{cause}</p>
      {onRetry && <calcite-button onClick={onRetry}>Retry</calcite-button>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="state">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
