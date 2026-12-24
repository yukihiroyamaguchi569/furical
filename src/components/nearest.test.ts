import { describe, expect, it } from 'vitest'
import { nearestIndex } from './nearest'

describe('nearestIndex', () => {
  const spans = [
    { left: 10, right: 30 },
    { left: 50, right: 60 },
    { left: 100, right: 140 },
  ]

  it.each([
    [-100, 0],
    [10, 0],
    [39, 0],
    // Exactly between two, the first one.
    [40, 0],
    [41, 1],
    [79, 1],
    [81, 2],
    [500, 2],
  ])('finds the nearest to %d', (x, index) => {
    expect(nearestIndex(x, spans)).toBe(index)
  })

  it('finds nothing among nothing', () => {
    expect(nearestIndex(5, [])).toBe(-1)
  })
})
