import { beforeEach, describe, expect, it } from 'vitest';
import { useContextStore } from './contextStore';

describe('contextStore', () => {
  beforeEach(() => useContextStore.setState({ activeContext: null }));

  it('starts without an active context', () => {
    expect(useContextStore.getState().activeContext).toBeNull();
  });

  it('switches between personal and organization contexts', () => {
    const { setActiveContext } = useContextStore.getState();

    setActiveContext({ type: 'personal', id: 'u-1', label: 'Espace personnel' });
    expect(useContextStore.getState().activeContext?.type).toBe('personal');

    setActiveContext({ type: 'organization', id: 'o-1', label: 'Acme', role: 'admin' });
    expect(useContextStore.getState().activeContext).toMatchObject({ type: 'organization', id: 'o-1' });

    setActiveContext(null);
    expect(useContextStore.getState().activeContext).toBeNull();
  });
});
