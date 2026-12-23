import { describe, expect, it } from 'vitest'
import { calculate, type Operator } from './calculate'

type Case = [left: number, operator: Operator, right: number, expected: number]

// toEqual and toBe use Object.is for numbers, so these cases also tell 0 from -0.
function expectValues(cases: Case[]) {
  it.each(cases)('%d %s %d = %d', (left, operator, right, expected) => {
    expect(calculate(left, operator, right)).toEqual({ ok: true, value: expected })
  })
}

describe('basic arithmetic', () => {
  expectValues([
    [2, 'add', 3, 5],
    [7, 'subtract', 4, 3],
    [6, 'multiply', 7, 42],
    [8, 'divide', 2, 4],
    [1, 'divide', 8, 0.125],
    [1200, 'add', 0, 1200],
    [0, 'divide', 5, 0],
  ])
})

describe('negative numbers', () => {
  expectValues([
    [3, 'subtract', 5, -2],
    [-3, 'add', -4, -7],
    [-3, 'subtract', -5, 2],
    [-1.5, 'multiply', 4, -6],
    [-1.5, 'multiply', -4, 6],
    [-9, 'divide', 2, -4.5],
  ])
})

describe('decimals without binary rounding errors', () => {
  expectValues([
    [0.1, 'add', 0.2, 0.3],
    [0.3, 'subtract', 0.1, 0.2],
    [1.1, 'multiply', 3, 3.3],
    [0.3, 'divide', 0.1, 3],
    [1.005, 'multiply', 100, 100.5],
    // Digits cancel out, so rounding the binary result to 15 digits would not be enough.
    [1000000.1, 'subtract', 1000000, 0.1],
    [999999999999.9, 'add', 0.1, 1000000000000],
    // These numbers are written in exponent notation.
    [0.0000001, 'add', 0.0000002, 0.0000003],
    [1e-7, 'divide', 4e7, 2.5e-15],
    [1.5e21, 'add', 1.5e21, 3e21],
  ])
})

describe('results that a number cannot hold exactly', () => {
  expectValues([
    [1, 'divide', 3, 0.3333333333333333],
    [2, 'divide', 3, 0.6666666666666666],
    [-1, 'divide', 3, -0.3333333333333333],
    // The exact quotient has 50 decimals and lies halfway between two numbers.
    [900719925474099.5, 'divide', 112589990684262.4, 8.000000000000004],
    // The rounded quotient is used as is, so multiplying back does not give 1.
    [0.3333333333333333, 'multiply', 3, 0.9999999999999999],
  ])
})

describe('large integers', () => {
  expectValues([
    [999999999999, 'add', 999999999999, 1999999999998],
    [999999999999, 'subtract', -999999999999, 1999999999998],
    [94906265, 'multiply', 94906265, 9007199136250225],
    [Number.MAX_SAFE_INTEGER, 'add', 0, Number.MAX_SAFE_INTEGER],
    // The exact product is 999999999998000000000001, so this is the nearest number.
    [999999999999, 'multiply', 999999999999, 9.99999999998e23],
  ])
})

describe('never returns -0', () => {
  expectValues([
    [0, 'multiply', -5, 0],
    [-0, 'add', -0, 0],
    [0, 'divide', -5, 0],
    [-0, 'multiply', 1, 0],
    [-1e-200, 'multiply', 1e-200, 0],
  ])
})

describe('division by zero', () => {
  it.each([5, -5, 0])('%d ÷ 0 fails', (left) => {
    expect(calculate(left, 'divide', 0)).toEqual({ ok: false, reason: 'divide-by-zero' })
    expect(calculate(left, 'divide', -0)).toEqual({ ok: false, reason: 'divide-by-zero' })
  })
})

describe('results and inputs that are not finite', () => {
  it.each<[number, Operator, number]>([
    [Number.MAX_VALUE, 'add', Number.MAX_VALUE],
    [-Number.MAX_VALUE, 'subtract', Number.MAX_VALUE],
    [1e200, 'multiply', 1e200],
    [1e200, 'divide', 1e-200],
    [Infinity, 'add', 1],
    [1, 'subtract', -Infinity],
    [NaN, 'multiply', 2],
    [NaN, 'divide', 0],
  ])('%d %s %d fails', (left, operator, right) => {
    expect(calculate(left, operator, right)).toEqual({ ok: false, reason: 'not-finite' })
  })

  it('accepts the largest number itself', () => {
    expect(calculate(Number.MAX_VALUE, 'add', 0)).toEqual({ ok: true, value: Number.MAX_VALUE })
  })
})
