import { Component, lazy, Suspense, type ReactNode } from 'react';
import { NOVA_GLB_URL } from './config';
import type { NovaProps } from './emotion';
import { NovaPlaceholder } from './NovaPlaceholder';

const NovaGlb = lazy(() => import('./NovaGlb'));

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Nova(props: NovaProps & { url?: string | null }) {
  const { url = NOVA_GLB_URL, ...state } = props;
  const placeholder = (
    <group scale={1.4}>
      <NovaPlaceholder {...state} />
    </group>
  );
  if (!url) return placeholder;
  return (
    <Fallback fallback={placeholder}>
      <Suspense fallback={placeholder}>
        <NovaGlb url={url} {...state} />
      </Suspense>
    </Fallback>
  );
}
