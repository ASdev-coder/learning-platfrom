/** `0.425` -> `43%` (ratios from the api are 0..1). */
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
