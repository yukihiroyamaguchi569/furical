import type { Operator } from './calculate'
import { formatNumber } from './formatNumber'

/** A calculation in the order it was typed, which is also the order it is calculated in. */
export type FormulaOf<N> = {
  first: N
  steps: { operator: Operator; operand: N }[]
}

export type Formula = FormulaOf<number>

/** The numbers count from 0 in the order typed. Everything between them is text. */
export type FormulaPart =
  { kind: 'text'; text: string } | { kind: 'number'; index: number; text: string }

const operatorSymbols: Record<Operator, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
}

/** Replaces every number and keeps the operators. */
export function mapNumbers<N, M>(
  { first, steps }: FormulaOf<N>,
  replace: (number: N, index: number) => M,
): FormulaOf<M> {
  return {
    first: replace(first, 0),
    steps: steps.map(({ operator, operand }, index) => ({
      operator,
      operand: replace(operand, index + 1),
    })),
  }
}

/** The formula as it is shown, in parts, from numbers that are already text. */
export function formulaParts({ first, steps }: FormulaOf<string>): FormulaPart[] {
  const closings = steps.map(({ operator }, index) =>
    needsParentheses(steps[index - 1]?.operator, operator) ? ')' : '',
  )
  const opening = '('.repeat(closings.filter((closing) => closing !== '').length)
  return [
    ...(opening ? [{ kind: 'text', text: opening } as const] : []),
    { kind: 'number', index: 0, text: first },
    ...steps.flatMap<FormulaPart>(({ operator, operand }, index) => [
      { kind: 'text', text: `${closings[index]} ${operatorSymbols[operator]} ` },
      { kind: 'number', index: index + 1, text: operand },
    ]),
  ]
}

/** The formula, such as `(12 + 3) × 500`. */
export function formatFormula(formula: Formula): string {
  return joinParts(mapNumbers(formula, formatNumber))
}

/** The formula continued with an operator that has no right number yet, such as `(12 + 3) ×`. */
export function partsWithOperator(
  { first, steps }: FormulaOf<string>,
  operator: Operator,
): FormulaPart[] {
  // The missing number is the last part, after the text with the operator.
  return formulaParts({ first, steps: [...steps, { operator, operand: '' }] })
    .slice(0, -1)
    .map((part, index, { length }) =>
      index === length - 1 ? { ...part, text: part.text.trimEnd() } : part,
    )
}

function joinParts(formula: FormulaOf<string>): string {
  return formulaParts(formula)
    .map(({ text }) => text)
    .join('')
}

/** Without parentheses, × or ÷ would seem to apply only to the last number of a sum. */
function needsParentheses(previous: Operator | undefined, operator: Operator): boolean {
  const isAfterSum = previous === 'add' || previous === 'subtract'
  return isAfterSum && (operator === 'multiply' || operator === 'divide')
}
