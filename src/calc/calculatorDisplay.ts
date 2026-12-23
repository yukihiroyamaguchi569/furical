import type { CalculatorState } from './calculatorInput'
import { formatEntry, formatNumber } from './formatNumber'
import { formatFormula, formatFormulaWithOperator } from './formula'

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

/** The whole formula, such as `(12 + 3) × 500`. Empty until an operator is pressed. */
export function formulaText(state: CalculatorState): string {
  switch (state.kind) {
    case 'entering':
      return state.pending
        ? `${formatFormulaWithOperator(state.pending.formula, state.pending.operator)} ${formatEntry(state.entry)}`
        : ''
    case 'awaiting-right':
      return formatFormulaWithOperator(state.pending.formula, state.pending.operator)
    case 'result':
    case 'failure':
      return state.formula.steps.length > 0 ? formatFormula(state.formula) : ''
  }
}
