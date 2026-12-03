/** Chia tiền VND nguyên, khớp thuật toán ở backend (phần dư dồn cho người đầu danh sách). */
export function previewEqual(total: number, count: number): number[] {
  if (total <= 0 || count <= 0) return [];
  const base = Math.floor(total / count);
  const rem = total % count;
  return Array.from({ length: count }, (_, i) => base + (i < rem ? 1 : 0));
}

export function parseVndInput(value: string): number {
  return parseInt(value.replace(/\D/g, '') || '0', 10);
}
