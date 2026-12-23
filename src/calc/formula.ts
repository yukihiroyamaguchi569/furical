import type { Operator } from './calculate'
import { formatNumber } from './formatNumber'

/** A calculation in the order it was typed, which is also the order it is calculated in. */
export type Formula = {
  first: number
  steps: { operator: Operator; operand: number }[]
}

const operatorSymbols: Record<Operator, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
}

/** The formula, such as `(12 + 3) × 500`. */
export function formatFormula({ first, steps }: Formula): string {
  return steps.reduce(
    (text, { operator, operand }, index) =>
      `${appendOperator(text, steps[index - 1]?.operator, operator)} ${formatNumber(operand)}`,
    formatNumber(first),
  )
}

/** The formula continued with an operator that has no right number yet, such as `(12 + 3) ×`. */
export function formatFormulaWithOperator(formula: Formula, operator: Operator): string {
  return appendOperator(formatFormula(formula), formula.steps.at(-1)?.operator, operator)
}

/** Without parentheses, × or ÷ would seem to apply only to the last number of a sum. */
function appendOperator(text: string, previous: Operator | undefined, operator: Operator): string {
  const isAfterSum = previous === 'add' || previous === 'subtract'
  const needsParentheses = isAfterSum && (operator === 'multiply' || operator === 'divide')
  const left = needsParentheses ? `(${text})` : text
  return `${left} ${operatorSymbols[operator]}`
}
