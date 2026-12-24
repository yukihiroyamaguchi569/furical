import { resultOf, type CalculatorState } from './calculatorInput'
import { formatEntry, formatNumber } from './formatNumber'
import {
  formulaParts,
  mapNumbers,
  partsWithOperator,
  type FormulaOf,
  type FormulaPart,
} from './formula'

/** One number, as the calculator holds it: a result until it is touched, then an entry. */
export type NumberState = Extract<CalculatorState, { kind: 'entering' | 'result' }>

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

/** The numbers of the calculation on the screen, or null until an operator is pressed. */
export function shownNumbers(state: CalculatorState): FormulaOf<NumberState> | null {
  switch (state.kind) {
    case 'entering': {
      if (!state.pending) return null
      const { formula, operator } = state.pending
      const { first, steps } = mapNumbers(formula, (number) => resultOf(number))
      const operand = { ...state, pending: null }
      return { first, steps: [...steps, { operator, operand }] }
    }
    case 'awaiting-right':
      return mapNumbers(state.pending.formula, (number) => resultOf(number))
    case 'result':
    case 'failure':
      return state.formula.steps.length > 0
        ? mapNumbers(state.formula, (number) => resultOf(number))
        : null
  }
}

/** The whole formula, such as `(12 + 3) × 500`. Empty until an operator is pressed. */
export function shownParts(state: CalculatorState): FormulaPart[] {
  const numbers = shownNumbers(state)
  if (!numbers) return []
  const texts = mapNumbers(numbers, displayText)
  return state.kind === 'awaiting-right'
    ? partsWithOperator(texts, state.pending.operator)
    : formulaParts(texts)
}

/**
 * About how wide a formula is, in em and never less than it really is, to choose a size that fits.
 * Digits and operators take twice the space of the marks and spaces between them.
 */
export function formulaWidth(formula: string): number {
  const narrow = formula.match(/[\s,.()]/g)?.length ?? 0
  return (formula.length - narrow) * 0.65 + narrow * 0.35
}
