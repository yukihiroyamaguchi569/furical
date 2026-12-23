import type { Operator } from './calculate'
import type { CalculatorState } from './calculatorInput'
import { formatEntry, formatNumber } from './formatNumber'

const operatorSymbols: Record<Operator, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
}

/** The main number. A failure has none; the screen words its message from `reason`. */
export function displayText(state: Exclude<CalculatorState, { kind: 'failure' }>): string {
  switch (state.kind) {
    case 'entering':
      return formatEntry(state.entry)
    case 'awaiting-right':
      return formatNumber(state.pending.left)
    case 'result':
      return formatNumber(state.value)
  }
}

/** The formula, such as `1,200 − 220`. Empty until an operator is pressed. */
export function formulaText(state: CalculatorState): string {
  switch (state.kind) {
    case 'entering':
      return state.pending ? joinFormula(state.pending, formatEntry(state.entry)) : ''
    case 'awaiting-right':
      return joinFormula(state.pending)
    case 'result':
    case 'failure':
      return state.calculation
        ? joinFormula(state.calculation, formatNumber(state.calculation.right))
        : ''
  }
}

function joinFormula(calculation: { left: number; operator: Operator }, right?: string): string {
  const left = `${formatNumber(calculation.left)} ${operatorSymbols[calculation.operator]}`
  return right === undefined ? left : `${left} ${right}`
}
