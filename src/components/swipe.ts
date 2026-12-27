export type Point = { x: number; y: number }

/** Shorter moves are taps on a key that slipped, in px. */
const MIN_DISTANCE = 50
/** How many times further sideways than up or down, so that scrolling the notes is not a swipe. */
const MIN_RATIO = 1.5

export function swipeDirection(from: Point, to: Point): 'left' | 'right' | null {
  const across = to.x - from.x
  const isSwipe = Math.abs(across) >= Math.max(MIN_DISTANCE, Math.abs(to.y - from.y) * MIN_RATIO)
  if (!isSwipe) return null
  return across < 0 ? 'left' : 'right'
}
