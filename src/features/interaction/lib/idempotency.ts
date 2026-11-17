/** Keep the key on network retries, replace it only when the logical request changes. */
export function createIdempotencySlot() {
  let current: { fingerprint: string; key: string } | undefined;
  return {
    keyFor(payload: unknown) {
      const fingerprint = JSON.stringify(payload);
      if (!current || current.fingerprint !== fingerprint) current = { fingerprint, key: crypto.randomUUID() };
      return current.key;
    },
    clear() { current = undefined; },
  };
}
