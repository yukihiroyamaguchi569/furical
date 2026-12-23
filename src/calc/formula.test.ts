import { describe, expect, it } from 'vitest'
import type { Operator } from './calculate'
import { formatFormula, formatFormulaWithOperator, type Formula } from './formula'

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

describe('formatFormulaWithOperator', () => {
  it.each<[expected: string, steps: Steps, operator: Operator]>([
    ['12 ×', [], 'multiply'],
    ['12 + 3 +', [['add', 3]], 'add'],
    ['12 + 3 −', [['add', 3]], 'subtract'],
    ['(12 + 3) ×', [['add', 3]], 'multiply'],
    ['(12 − 3) ÷', [['subtract', 3]], 'divide'],
    ['12 × 3 ÷', [['multiply', 3]], 'divide'],
    ['12 ÷ 3 +', [['divide', 3]], 'add'],
  ])('%s', (expected, steps, operator) => {
    expect(formatFormulaWithOperator(formulaOf(12, steps), operator)).toBe(expected)
  })
})
