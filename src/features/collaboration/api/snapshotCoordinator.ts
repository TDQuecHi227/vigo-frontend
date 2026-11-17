/** If an event races a snapshot, read once more after that snapshot settles. */
export function createSnapshotCoordinator(refresh: () => Promise<unknown>) {
  let dirty = false;
  let active = true;
  let pending: Promise<void> | null = null;
  return {
    request(): Promise<void> {
      if (!active) return Promise.resolve();
      dirty = true;
      if (pending) return pending;
      pending = (async () => { while (active && dirty) { dirty = false; await refresh(); } })().finally(() => { pending = null; });
      return pending;
    },
    dispose() { active = false; dirty = false; },
  };
}
