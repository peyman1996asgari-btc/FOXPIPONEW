import { Component } from 'react';
import type { ReactNode } from 'react';
import { reportError } from './report';

export interface ErrorBoundaryProps {
  /** root = whole app, shell = one shell frame, module = one module route. */
  scope: 'root' | 'shell' | 'module';
  moduleId?: string;
  /** Receives a reset function that clears the error and renders the children again. */
  fallback: (reset: () => void) => ReactNode;
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Three levels of isolation: a crash in one module never takes down the shell or the other modules. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    const path = typeof window === 'undefined' ? undefined : window.location.pathname;
    reportError(error, {
      moduleId: this.props.moduleId,
      path,
      code: `BOUNDARY_${this.props.scope.toUpperCase()}`,
    });
  }

  private reset = (): void => this.setState({ failed: false });

  render(): ReactNode {
    return this.state.failed ? this.props.fallback(this.reset) : this.props.children;
  }
}
