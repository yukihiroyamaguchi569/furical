import { describe, expect, it } from 'vitest'
import { displayText, formulaWidth, shownParts } from './calculatorDisplay'
import {
  initialState,
  pressKey,
  valueToKeep,
  type CalculatorKey,
  type CalculatorState,
} from './calculatorInput'

const keys: Record<string, CalculatorKey> = {
  '[00]': '00',
  '.': 'decimalPoint',
  C: 'clear',
  '⌫': 'backspace',
  '±': 'toggleSign',
  '+': 'add',
  '−': 'subtract',
  '×': 'multiply',
  '÷': 'divide',
  '=': 'equals',
  0: '0',
  1: '1',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
}

/** Presses the keys of a sequence such as `1200 − 220 =`, one per character except `[00]`. */
function pressAll(sequence: string): CalculatorState {
  return (sequence.match(/\[00\]|\S/g) ?? []).reduce<CalculatorState>((state, label) => {
    const key = keys[label]
    if (!key) throw new Error(`Unknown key: ${label}`)
    return pressKey(state, key)
  }, initialState)
}

function show(state: CalculatorState): string {
  return state.kind === 'failure' ? `failure: ${state.reason}` : displayText(state)
}

type Case = [sequence: string, expected: string]

function expectDisplay(cases: Case[]) {
  it.each(cases)('%s → %s', (sequence, expected) => {
    expect(show(pressAll(sequence))).toBe(expected)
  })
}

// About 1E312, above the largest number (about 1.8E308).
const OVERFLOW = `999999999999${' × 999999999999'.repeat(25)}`

describe('typing a number', () => {
  expectDisplay([
    ['', '0'],
    ['1234567', '1,234,567'],
    ['1[00]', '100'],
    ['1.', '1.'],
    ['1.50', '1.50'],
    ['1234.50', '1,234.50'],
    ['.', '0.'],
    ['.05', '0.05'],
    ['5 + .', '0.'],
  ])
})

describe('typing that is ignored', () => {
  expectDisplay([
    ['007', '7'],
    ['0[00]', '0'],
    ['[00]5', '5'],
    ['1.2.3', '1.23'],
    ['1..', '1.'],
    ['1234567890123', '123,456,789,012'],
    ['1.234567890123', '1.23456789012'],
    ['12345678901[00]', '12,345,678,901'],
    ['1234567890[00]', '123,456,789,000'],
    ['± 0', '-0'],
  ])
})

describe('⌫', () => {
  expectDisplay([
    ['123 ⌫', '12'],
    ['1.5 ⌫', '1.'],
    ['1.5 ⌫⌫', '1'],
    ['1.5 ⌫⌫ .', '1.'],
    ['1 ⌫', '0'],
    ['1 ⌫⌫', '0'],
    ['5 ± ⌫', '0'],
    ['12 + 34 ⌫ =', '15'],
    // Only a number being typed can be shortened.
    ['12 + ⌫', '12'],
    ['12 + 34 = ⌫', '46'],
  ])
})

describe('±', () => {
  expectDisplay([
    ['5 ±', '-5'],
    ['5 ± ±', '5'],
    ['1.50 ±', '-1.50'],
    ['1234 ±', '-1,234'],
    ['123456789012 ±', '-123,456,789,012'],
    ['± 5', '-5'],
    ['± .5', '-0.5'],
    ['8 × ± 3 =', '-24'],
    ['8 × 3 ± =', '-24'],
    ['5 + 3 = ±', '-8'],
    ['5 + 3 = ± + 1 =', '-7'],
    ['± =', '0'],
    ['5 − 5 = ±', '0'],
  ])
})

describe('calculating', () => {
  expectDisplay([
    ['1200 − 220 =', '980'],
    ['1200 − 220', '220'],
    ['1200 −', '1,200'],
    ['0.1 + 0.2 =', '0.3'],
    ['+ 5 =', '5'],
    // In the order typed, without precedence.
    ['2 + 3 × 4 =', '20'],
    ['2 + 3 ×', '5'],
    // The last of several operators wins.
    ['8 + − × 2 =', '16'],
    ['2 + 3 × − 4 =', '1'],
    // The right number is missing, so = is ignored and typing can go on.
    ['5 + =', '5'],
    ['5 + = 3 =', '8'],
  ])
})

describe('after =', () => {
  expectDisplay([
    ['5 + 3 = 2', '2'],
    ['5 + 3 = 2 =', '2'],
    ['5 + 3 = .', '0.'],
    ['5 + 3 = [00]', '0'],
    ['5 + 3 = × 2 =', '16'],
    ['5 + 3 = = =', '8'],
    ['1.50 =', '1.5'],
    ['1.50 = 2', '2'],
  ])
})

describe('C', () => {
  it.each(['12', '12 +', '12 + 3', '12 + 3 =', '1 ÷ 0 ='])('%s C clears everything', (sequence) => {
    expect(pressAll(`${sequence} C`)).toEqual(initialState)
  })
})

describe('failures', () => {
  expectDisplay([
    ['5 ÷ 0 =', 'failure: divide-by-zero'],
    ['5 ÷ 0 +', 'failure: divide-by-zero'],
    ['5 ÷ 0.0 =', 'failure: divide-by-zero'],
    [`${OVERFLOW} =`, 'failure: not-finite'],
    ['5 ÷ 0 = 7', '7'],
    ['5 ÷ 0 = [00]', '0'],
    ['5 ÷ 0 = 7 + 1 =', '8'],
  ])

  it.each(['.', '⌫', '±', '+', '−', '×', '÷', '='])('ignores %s', (label) => {
    expect(pressAll(`5 ÷ 0 = ${label}`)).toEqual(pressAll('5 ÷ 0 ='))
  })
})

describe('rounding only for display', () => {
  expectDisplay([
    ['1 ÷ 3 =', '0.333333333333'],
    ['2 ÷ 3 =', '0.666666666667'],
    ['1 ÷ 3 × 3 =', '1'],
    ['1 ÷ 3 = × 3 =', '1'],
    ['999999999999 + 1 =', '1E12'],
    ['0.0000001 +', '1E-7'],
  ])
})

describe('formula', () => {
  it.each<Case>([
    ['1200', ''],
    ['1200 −', '1,200 −'],
    ['1200 − 220', '1,200 − 220'],
    ['1200 − 1.50', '1,200 − 1.50'],
    ['1200 − 220 =', '1,200 − 220'],
    ['1200 − 220 = =', '1,200 − 220'],
    ['1200 − 220 = +', '1,200 − 220 +'],
    ['1200 − 220 = 5', ''],
    ['1200 − 220 = ±', ''],
    ['6 ÷ 2 ± =', '6 ÷ -2'],
    ['1 ÷ 3 ×', '1 ÷ 3 ×'],
    ['5 =', ''],
    // The whole formula, with the number as it is typed.
    ['12 + 3 ×', '(12 + 3) ×'],
    ['12 + 3 × 50', '(12 + 3) × 50'],
    ['12 + 3 × 1.', '(12 + 3) × 1.'],
    ['12 + 3 × 500 =', '(12 + 3) × 500'],
    ['12 × 3 + 500 =', '12 × 3 + 500'],
    ['12 + 3 × ±', '(12 + 3) × -0'],
    // Another operator replaces the last one, and its parentheses.
    ['12 + 3 × +', '12 + 3 +'],
    ['12 + 3 + ×', '(12 + 3) ×'],
    ['12 + ×', '12 ×'],
    // After =
    ['12 + 3 = ×', '(12 + 3) ×'],
    ['12 + 3 = × 500 =', '(12 + 3) × 500'],
    ['12 + 3 = 4 × 5', '4 × 5'],
    ['12 + 3 = ± × 2', '-15 × 2'],
    ['5 = + 1', '5 + 1'],
    ['1 ÷ 3 = ± +', '-0.333333333333 +'],
    // A failure keeps the step that failed. A new number starts a new formula.
    ['5 ÷ 0 =', '5 ÷ 0'],
    ['12 + 3 ÷ 0 =', '(12 + 3) ÷ 0'],
    ['12 + 3 ÷ 0 ×', '(12 + 3) ÷ 0'],
    ['12 + 3 ÷ 0 = 7 + 1', '7 + 1'],
    ['12 + 3 × C', ''],
  ])('%s → "%s"', (sequence, expected) => {
    const parts = shownParts(pressAll(sequence))
    expect(parts.map(({ text }) => text).join('')).toBe(expected)
  })
})

describe('formulaWidth', () => {
  it.each([
    ['', 0],
    ['12', 1.3],
    ['12 × 3', 3.3],
    ['(1.5 + 2) ÷ -3', 7],
    ['1,200 − 3', 4.95],
  ])('"%s" takes about %d em', (formula, width) => {
    expect(formulaWidth(formula)).toBeCloseTo(width)
  })
})

describe('formula in the state', () => {
  it('keeps the numbers as typed, not rounded results', () => {
    expect(pressAll('1 ÷ 3 × 3.0 =')).toMatchObject({
      formula: {
        first: 1,
        steps: [
          { operator: 'divide', operand: 3 },
          { operator: 'multiply', operand: 3 },
        ],
      },
    })
  })

  it('does not change an earlier state', () => {
    const earlier = pressAll('12 + 3 =')
    const copy = structuredClone(earlier)
    pressKey(pressKey(pressKey(earlier, 'multiply'), '5'), 'equals')
    expect(earlier).toEqual(copy)
  })
})

describe('value to keep on a sticky note', () => {
  it.each<[sequence: string, expected: number]>([
    ['', 0],
    ['1200', 1200],
    ['1.', 1],
    ['±', 0],
    ['1200 − 220', 980],
    ['1200 − 220 =', 980],
    ['2 + 3 × 4', 20],
    ['1200 −', 1200],
    ['2 + 3 ×', 5],
    ['1 ÷ 3', 0.333333333333],
    ['1 ÷ 3 =', 0.333333333333],
    ['1 ÷ 3 ×', 0.333333333333],
    ['2 ÷ 3 =', 0.666666666667],
    ['1 ÷ 3 × 3 =', 1],
  ])('%s → %d', (sequence, value) => {
    expect(valueToKeep(pressAll(sequence))).toMatchObject({ ok: true, value })
  })

  const sum = { first: 12, steps: [{ operator: 'add', operand: 3 }] }
  const product = { first: 12, steps: [...sum.steps, { operator: 'multiply', operand: 500 }] }

  it.each([
    ['12 + 3 × 500 =', product],
    ['12 + 3 × 500', product],
    ['12 + 3 ×', sum],
    ['12 + 3 = ×', sum],
    ['1200', { first: 1200, steps: [] }],
    ['1200 =', { first: 1200, steps: [] }],
    ['1200 −', { first: 1200, steps: [] }],
    ['12 + 3 = ±', { first: -15, steps: [] }],
  ])('%s comes with its formula', (sequence, formula) => {
    expect(valueToKeep(pressAll(sequence))).toMatchObject({ ok: true, formula })
  })

  it('rounds the value but not the formula', () => {
    expect(valueToKeep(pressAll('1 ÷ 3 = ± × 1 ='))).toEqual({
      ok: true,
      value: -0.333333333333,
      formula: { first: -1 / 3, steps: [{ operator: 'multiply', operand: 1 }] },
    })
  })

  it.each(['5 ÷ 0', '5 ÷ 0 ='])('%s cannot be kept', (sequence) => {
    expect(valueToKeep(pressAll(sequence))).toEqual({ ok: false, reason: 'divide-by-zero' })
  })

  it('cannot keep an overflow', () => {
    expect(valueToKeep(pressAll(OVERFLOW))).toEqual({ ok: false, reason: 'not-finite' })
  })
})
