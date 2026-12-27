import { Component, type ReactNode } from 'react';
import { ErrorState } from './States';

interface Props { label: string; children: ReactNode; onRetry?: () => void }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <ErrorState
        title={`${this.props.label} stopped working`}
        cause={error.message}
        onRetry={this.props.onRetry ?? (() => this.setState({ error: null }))}
      />
    );
  }
}
