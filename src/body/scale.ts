/** How many bands lie below this value. A value on a bound belongs to the band above it. */
export function bandIndex(value: number, bounds: readonly number[]): number {
  return bounds.filter((bound) => value >= bound).length
}

/**
 * Where a value lies on a scale of bands that are all equally wide, from 0 to 1. The bands at the
 * ends are open, so they get the range of their neighbour, and what goes beyond stays at the end.
 */
export function scalePosition(value: number, bounds: readonly number[]): number {
  const [first = 0, second = 0] = bounds
  const [beforeLast = 0, last = 0] = bounds.slice(-2)
  const edges = [2 * first - second, ...bounds, 2 * last - beforeLast]
  const index = bandIndex(value, bounds)
  const [from = 0, to = 0] = edges.slice(index)
  const within = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return (index + within) / (bounds.length + 1)
}
