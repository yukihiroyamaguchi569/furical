import { calculate, operators, type CalculationResult, type Operator } from './calculate'
import { displayText } from './calculatorDisplay'
import {
  entryValue,
  pressKey,
  resultOf,
  type CalculatorKey,
  type CalculatorState,
  type ValueWithFormula,
} from './calculatorInput'
import { roundForDisplay } from './formatNumber'
import { formulaParts, mapNumbers, type Formula, type FormulaOf, type FormulaPart } from './formula'

/** One number, as the calculator holds it: a result until it is touched, then an entry. */
type NumberState = Extract<CalculatorState, { kind: 'entering' | 'result' }>

/** `selected` is the place of the number that the keys change, counted from 0. */
export type FormulaEdit = { formula: FormulaOf<NumberState>; selected: number }

/** The keys that change a number. The others would change the calculation around it. */
export type EditKey = Exclude<CalculatorKey, Operator | 'equals'>

export type EditPart =
  | Extract<FormulaPart, { kind: 'text' }>
  | (Extract<FormulaPart, { kind: 'number' }> & { selected: boolean })

/** Starts with the first number selected. A value without a formula is edited as one number. */
export function startEdit(note: { value: number; formula?: Formula }): FormulaEdit {
  const formula = note.formula ?? { first: note.value, steps: [] }
  return { formula: mapNumbers(formula, (number) => resultOf(number)), selected: 0 }
}

/** Ignores a place that has no number. */
export function selectNumber(edit: FormulaEdit, index: number): FormulaEdit {
  const exists = Number.isInteger(index) && index >= 0 && index <= edit.formula.steps.length
  return exists ? { ...edit, selected: index } : edit
}

export function isEditKey(key: CalculatorKey): key is EditKey {
  return key !== 'equals' && !operators.some((operator) => operator === key)
}

/** Changes the selected number by the rules of the calculator. Other keys change nothing. */
export function pressEditKey(edit: FormulaEdit, key: CalculatorKey): FormulaEdit {
  if (!isEditKey(key)) return edit
  const formula = mapNumbers(edit.formula, (number, index) =>
    index === edit.selected ? pressNumberKey(number, key) : number,
  )
  return { ...edit, formula }
}

function pressNumberKey(number: NumberState, key: EditKey): NumberState {
  const next = pressKey(number, key)
  // Only an operator or = leads to the other states.
  return next.kind === 'entering' || next.kind === 'result' ? next : number
}

/** The formula to show, with a number being typed shown as typed. */
export function editParts({ formula, selected }: FormulaEdit): EditPart[] {
  return formulaParts(mapNumbers(formula, displayText)).map((part) =>
    part.kind === 'number' ? { ...part, selected: part.index === selected } : part,
  )
}

/** What the note becomes: the value is rounded as it is displayed, the formula is not. */
export function editResult(edit: FormulaEdit): ValueWithFormula {
  const formula = mapNumbers(edit.formula, (number) =>
    number.kind === 'entering' ? entryValue(number.entry) : number.value,
  )
  const result = evaluate(formula)
  return result.ok ? { ok: true, value: roundForDisplay(result.value), formula } : result
}

/** Calculates in the order typed, as the calculator did, without rounding in between. */
function evaluate({ first, steps }: Formula): CalculationResult {
  return steps.reduce<CalculationResult>(
    (left, { operator, operand }) => (left.ok ? calculate(left.value, operator, operand) : left),
    { ok: true, value: first },
  )
}
