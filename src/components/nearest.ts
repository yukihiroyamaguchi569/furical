/** The place of the span that is nearest to `x`, or -1 when there is none. */
export function nearestIndex(x: number, spans: { left: number; right: number }[]): number {
  const distances = spans.map(({ left, right }) => Math.max(left - x, x - right))
  return distances.indexOf(Math.min(...distances))
}
