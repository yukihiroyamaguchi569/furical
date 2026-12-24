import { describe, expect, it } from 'vitest'
import { formatHundredths, formatNumber, roundForDisplay } from './formatNumber'

describe('formatNumber', () => {
  it.each<[number, string]>([
    [0, '0'],
    [1234567.5, '1,234,567.5'],
    [-1234, '-1,234'],
    [1234.56789012345, '1,234.56789012'],
    // Halves round away from zero, in decimal.
    [10000000000.05, '10,000,000,000.1'],
    [-10000000000.05, '-10,000,000,000.1'],
    // The largest and smallest numbers without an exponent.
    [999999999999, '999,999,999,999'],
    [999999999999.4, '999,999,999,999'],
    [0.000001, '0.000001'],
    // Beyond them.
    [999999999999.5, '1E12'],
    [-1234567890123456, '-1.23456789012E15'],
    [Number.MAX_VALUE, '1.79769313486E308'],
    [0.00000099, '9.9E-7'],
    [-1 / 3e9, '-3.33333333333E-10'],
  ])('%d → %s', (value, expected) => {
    expect(formatNumber(value)).toBe(expected)
  })
})

describe('roundForDisplay', () => {
  it.each([0, 1 / 3, -2 / 3, 10000000000.05, 999999999999.5, 1234567890123456, 1 / 3e9])(
    '%d is shown the same before and after rounding',
    (value) => {
      expect(formatNumber(roundForDisplay(value))).toBe(formatNumber(value))
    },
  )

  it.each([
    [1 / 3, 0.333333333333],
    [1234567890123456, 1234567890120000],
  ])('%d → %d', (value, expected) => {
    expect(roundForDisplay(value)).toBe(expected)
  })
})

describe('formatHundredths', () => {
  it.each([
    [976, '976'],
    [1348.67, '1,348.67'],
    [0.5, '0.5'],
    [0, '0'],
    [-1.67, '-1.67'],
    [333333333333.33, '333,333,333,333.33'],
    [-999999999999.99, '-999,999,999,999.99'],
    [1e12, '1E12'],
    [2.5e299, '2.5E299'],
  ])('%d → %s', (value, text) => {
    expect(formatHundredths(value)).toBe(text)
  })
})
