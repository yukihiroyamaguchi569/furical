import { calculate, operators, type CalculationResult, type Operator } from './calculate'
import { displayText, shownNumbers, type NumberState } from './calculatorDisplay'
import {
  entryValue,
  pressKey,
  resultOf,
  toggleEntrySign,
  type CalculatorKey,
  type CalculatorState,
  type ValueWithFormula,
} from './calculatorInput'
import { roundForDisplay } from './formatNumber'
import { formulaParts, mapNumbers, type Formula, type FormulaOf, type FormulaPart } from './formula'

/** `selected` is the place of the number that the keys change, counted from 0. */
export type FormulaEdit = { formula: FormulaOf<NumberState>; selected: number }

/** The keys that change a number. The others would change the calculation around it. */
export type EditKey = Exclude<CalculatorKey, Operator | 'equals'>

export type EditPart =
  | Extract<FormulaPart, { kind: 'text' }>
  | (Extract<FormulaPart, { kind: 'number' }> & { selected: boolean })

/** Starts with the first number selected. A value without a formula is edited as one number. */
export function startEdit(note: { value: number; formula?: Formula }): FormulaEdit {
  return startFormulaEdit(note.formula ?? { first: note.value, steps: [] })
}

function startFormulaEdit(formula: Formula): FormulaEdit {
  return { formula: mapNumbers(formula, (number) => resultOf(number)), selected: 0 }
}

/**
 * Starts with this number of the calculation on the screen selected. An operator without a right
 * number is not part of the edit.
 */
export function startStateEdit(state: CalculatorState, index: number): FormulaEdit | null {
  const numbers = shownNumbers(state)
  return numbers && selectNumber(startFormulaEdit(mapNumbers(numbers, numberValue)), index)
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
  const formula = editedFormula(edit)
  const result = evaluate(formula)
  return result.ok ? { ok: true, value: roundForDisplay(result.value), formula } : result
}

/**
 * The calculation of `state` with the numbers of the edit, to go on from the same point. An edit
 * without an answer changes nothing.
 */
export function applyEdit(state: CalculatorState, edit: FormulaEdit): CalculatorState {
  const formula = editedFormula(edit)
  const result = evaluate(formula)
  if (!result.ok) return state
  if (state.kind === 'awaiting-right') {
    return { ...state, pending: { ...state.pending, left: result.value, formula } }
  }
  if (state.kind !== 'entering') return { kind: 'result', value: result.value, formula }

  // The last number is still being typed, so it is not part of the calculated value yet.
  const last = edit.formula.steps.at(-1)?.operand
  const settled = { ...formula, steps: formula.steps.slice(0, -1) }
  const left = evaluate(settled)
  if (!state.pending || !last || !left.ok) return state
  const pending = { ...state.pending, left: left.value, formula: settled }
  return { ...state, pending, entry: editedEntry(state.entry, last) }
}

/** The entry to go on typing. Without new digits it stays as typed, such as `1.`. */
function editedEntry(entry: string, number: NumberState): string {
  if (number.kind === 'entering') return number.entry
  return number.value === entryValue(entry) ? entry : toggleEntrySign(entry)
}

function editedFormula(edit: FormulaEdit): Formula {
  return mapNumbers(edit.formula, numberValue)
}

function numberValue(number: NumberState): number {
  return number.kind === 'entering' ? entryValue(number.entry) : number.value
}

/** Calculates in the order typed, as the calculator did, without rounding in between. */
function evaluate({ first, steps }: Formula): CalculationResult {
  return steps.reduce<CalculationResult>(
    (left, { operator, operand }) => (left.ok ? calculate(left.value, operator, operand) : left),
    { ok: true, value: first },
  )
}
