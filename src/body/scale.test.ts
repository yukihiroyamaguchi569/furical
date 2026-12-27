import { describe, expect, it } from 'vitest'
import { bandIndex, scalePosition } from './scale'

const bmi = [18.5, 25, 30, 35, 40]
const gfr = [15, 30, 45, 60, 90]

describe('scalePosition', () => {
  // In sixths, which is one band.
  it.each([
    ['the start', bmi, 12, 0],
    ['below the start', bmi, 1, 0],
    ['the middle of the first band', bmi, 15.25, 0.5],
    ['the first bound', bmi, 18.5, 1],
    ['the middle of a band', bmi, 21.75, 1.5],
    ['a later bound', bmi, 25, 2],
    ['the last bound', bmi, 40, 5],
    ['the end', bmi, 45, 6],
    ['beyond the end', bmi, 50, 6],
    ['0', gfr, 0, 0],
    ['a wider band', gfr, 75, 4.5],
    ['the middle of the last band', gfr, 105, 5.5],
    ['far beyond the end', gfr, 743.8, 6],
  ])('puts %s where it belongs', (_, bounds, value, bands) => {
    expect(scalePosition(value, bounds)).toBeCloseTo(bands / 6, 10)
  })
})

describe('bandIndex', () => {
  it.each([
    [18.4, 0],
    [18.5, 1],
    [24.9, 1],
    [25, 2],
    [39.9, 4],
    [40, 5],
    [99, 5],
  ])('puts %d in the band %d', (value, index) => {
    expect(bandIndex(value, bmi)).toBe(index)
  })
})
