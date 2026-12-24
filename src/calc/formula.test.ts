import { describe, expect, it } from 'vitest'
import type { Operator } from './calculate'
import { formatNumber } from './formatNumber'
import { formatFormula, partsWithOperator, formulaParts, mapNumbers, type Formula } from './formula'

type Steps = [operator: Operator, operand: number][]

function formulaOf(first: number, steps: Steps): Formula {
  return { first, steps: steps.map(([operator, operand]) => ({ operator, operand })) }
}

describe('formatFormula', () => {
  it.each<[expected: string, first: number, steps: Steps]>([
    ['12', 12, []],
    ['12 + 3', 12, [['add', 3]]],
    // prettier-ignore
    ['(12 + 3) × 500', 12, [['add', 3], ['multiply', 500]]],
    // prettier-ignore
    ['(12 − 3) ÷ 2', 12, [['subtract', 3], ['divide', 2]]],
    // prettier-ignore
    ['12 × 3 + 500', 12, [['multiply', 3], ['add', 500]]],
    // prettier-ignore
    ['12 ÷ 3 − 1', 12, [['divide', 3], ['subtract', 1]]],
    // prettier-ignore
    ['100 − 20 − 30', 100, [['subtract', 20], ['subtract', 30]]],
    // prettier-ignore
    ['100 ÷ 5 ÷ 2', 100, [['divide', 5], ['divide', 2]]],
    // prettier-ignore
    ['(1 + 2) × 3 × 4', 1, [['add', 2], ['multiply', 3], ['multiply', 4]]],
    // prettier-ignore
    ['((1 + 2) × 3 + 4) × 5', 1, [['add', 2], ['multiply', 3], ['add', 4], ['multiply', 5]]],
    // prettier-ignore
    ['(-12 + -3) × -5', -12, [['add', -3], ['multiply', -5]]],
    ['12 × -3', 12, [['multiply', -3]]],
    ['1,234.5 + 0.05', 1234.5, [['add', 0.05]]],
    ['1E12 + 1.5E-7', 1e12, [['add', 1.5e-7]]],
  ])('%s', (expected, first, steps) => {
    expect(formatFormula(formulaOf(first, steps))).toBe(expected)
  })
})

describe('partsWithOperator', () => {
  it.each<[expected: string, steps: Steps, operator: Operator]>([
    ['12 ×', [], 'multiply'],
    ['12 + 3 +', [['add', 3]], 'add'],
    ['12 + 3 −', [['add', 3]], 'subtract'],
    ['(12 + 3) ×', [['add', 3]], 'multiply'],
    ['(12 − 3) ÷', [['subtract', 3]], 'divide'],
    ['12 × 3 ÷', [['multiply', 3]], 'divide'],
    ['12 ÷ 3 +', [['divide', 3]], 'add'],
  ])('%s', (expected, steps, operator) => {
    const texts = mapNumbers(formulaOf(12, steps), String)
    const parts = partsWithOperator(texts, operator)
    expect(parts.map(({ text }) => text).join('')).toBe(expected)
  })
})

describe('formulaParts', () => {
  const nested = formulaOf(1, [
    ['add', 2],
    ['multiply', 3],
    ['add', 4],
    ['multiply', 5],
  ])

  it('numbers the numbers, and joins the parentheses that open together', () => {
    expect(formulaParts(mapNumbers(nested, String))).toEqual([
      { kind: 'text', text: '((' },
      { kind: 'number', index: 0, text: '1' },
      { kind: 'text', text: ' + ' },
      { kind: 'number', index: 1, text: '2' },
      { kind: 'text', text: ') × ' },
      { kind: 'number', index: 2, text: '3' },
      { kind: 'text', text: ' + ' },
      { kind: 'number', index: 3, text: '4' },
      { kind: 'text', text: ') × ' },
      { kind: 'number', index: 4, text: '5' },
    ])
  })

  it('has no text before the first number without parentheses', () => {
    expect(formulaParts({ first: '12', steps: [] })).toEqual([
      { kind: 'number', index: 0, text: '12' },
    ])
  })

  it('shows the numbers as given, such as one being typed', () => {
    const parts = formulaParts({ first: '-0', steps: [{ operator: 'divide', operand: '1.50' }] })
    expect(parts.map(({ text }) => text)).toEqual(['-0', ' ÷ ', '1.50'])
  })

  it.each([nested, formulaOf(12, []), formulaOf(-1234.5, [['subtract', 1e12]])])(
    'joins to the same text as formatFormula: %j',
    (formula) => {
      const parts = formulaParts(mapNumbers(formula, formatNumber))
      expect(parts.map(({ text }) => text).join('')).toBe(formatFormula(formula))
    },
  )
})

describe('mapNumbers', () => {
  it('replaces the numbers by their place and leaves the given formula as it was', () => {
    const before = formulaOf(12, [
      ['add', 3],
      ['multiply', 500],
    ])
    const copy = structuredClone(before)
    expect(mapNumbers(before, (number, index) => (index === 1 ? 30 : number))).toEqual(
      formulaOf(12, [
        ['add', 30],
        ['multiply', 500],
      ]),
    )
    expect(before).toEqual(copy)
  })
})
