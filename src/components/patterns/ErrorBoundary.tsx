import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from '@/components/states/ErrorState';

interface Props {
  children: ReactNode;
  /** Changing this value (e.g. the pathname) clears a caught error. */
  resetKey?: string;
  onError?: (error: Error, info: ErrorInfo) => void;
}
interface State {
  error: Error | null;
}

/** Catches render errors in a subtree so the shell (sidebar, top bar) keeps working. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info);
  }
  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }
  render() {
    if (this.state.error) {
      return (
        <ErrorState
          headingLevel={1}
          title="This page could not be shown"
          message="Something broke while showing this page. Nothing was changed."
          onRetry={() => this.setState({ error: null })}
        />
      );
    }
    return this.props.children;
  }
}
