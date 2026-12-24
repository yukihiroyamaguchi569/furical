import { calculate, type CalculationResult, type Operator } from './calculate'
import { roundForDisplay } from './formatNumber'
import type { Formula } from './formula'

export type DigitKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00'

export type CalculatorKey =
  DigitKey | Operator | 'decimalPoint' | 'clear' | 'backspace' | 'toggleSign' | 'equals'

/** `left` is the value of `formula`, not rounded. */
type Pending = { left: number; formula: Formula; operator: Operator }
type FailedCalculation = Extract<CalculationResult, { ok: false }>
type FailureReason = FailedCalculation['reason']

/** The user is typing a number. `entry` is the text as typed, such as `1.` or `-0`. */
type Entering = { kind: 'entering'; pending: Pending | null; entry: string }
/** An operator was pressed and the right number has not been started. */
type AwaitingRight = { kind: 'awaiting-right'; pending: Pending }
/** `value` is not rounded. `formula` has no steps when no calculation led to it. */
type Result = { kind: 'result'; value: number; formula: Formula }
/** `formula` ends with the step that failed. */
type Failure = { kind: 'failure'; reason: FailureReason; formula: Formula }

export type CalculatorState = Entering | AwaitingRight | Result | Failure

/** `value` is rounded as it is displayed, and `formula` is not. */
export type ValueWithFormula = { ok: true; value: number; formula: Formula } | FailedCalculation

const MAX_ENTRY_DIGITS = 12

export const initialState: Entering = {
  kind: 'entering',
  pending: null,
  entry: '0',
}

/** Returns the state after one key press. A key that does nothing returns an equal state. */
export function pressKey(state: CalculatorState, key: CalculatorKey): CalculatorState {
  switch (key) {
    case 'clear':
      return initialState
    case 'backspace':
      return pressBackspace(state)
    case 'toggleSign':
      return pressToggleSign(state)
    case 'decimalPoint':
      return pressDecimalPoint(state)
    case 'equals':
      return pressEquals(state)
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
      return pressOperator(state, key)
    default:
      return pressDigits(state, key)
  }
}

/**
 * What to keep on a sticky note: the value, rounded exactly as it is displayed, and the formula
 * that led to it, not rounded and without an operator that has no right number yet.
 */
export function valueToKeep(state: CalculatorState): ValueWithFormula {
  if (state.kind === 'awaiting-right') {
    const { left, formula } = state.pending
    return { ok: true, value: roundForDisplay(left), formula }
  }
  const settled = state.kind === 'entering' ? settle(state) : state
  return settled.kind === 'failure'
    ? { ok: false, reason: settled.reason }
    : { ok: true, value: roundForDisplay(settled.value), formula: settled.formula }
}

/** The number being typed, or a new one when the user is not typing. */
function continueEntry(state: CalculatorState): Entering {
  if (state.kind === 'entering') return state
  return state.kind === 'awaiting-right'
    ? { ...initialState, pending: state.pending }
    : initialState
}

function pressDigits(state: CalculatorState, digits: DigitKey): Entering {
  const current = continueEntry(state)
  return { ...current, entry: appendDigits(current.entry, digits) }
}

/** Ignores the whole key when it does not fit, so `00` never adds a single zero. */
function appendDigits(entry: string, digits: DigitKey): string {
  const isZero = entry === '0' || entry === '-0'
  const next = isZero ? entry.slice(0, -1) + Number(digits) : entry + digits
  return next.replace(/\D/g, '').length > MAX_ENTRY_DIGITS ? entry : next
}

function pressDecimalPoint(state: CalculatorState): CalculatorState {
  if (state.kind === 'failure') return state
  const current = continueEntry(state)
  return current.entry.includes('.') ? current : { ...current, entry: `${current.entry}.` }
}

function pressBackspace(state: CalculatorState): CalculatorState {
  if (state.kind !== 'entering') return state
  const entry = state.entry.slice(0, -1)
  return { ...state, entry: entry === '' || entry === '-' ? '0' : entry }
}

function pressToggleSign(state: CalculatorState): CalculatorState {
  if (state.kind === 'failure') return state
  // Subtracting from 0 keeps 0 from becoming -0.
  if (state.kind === 'result') return resultOf(0 - state.value)
  const current = continueEntry(state)
  return { ...current, entry: toggleEntrySign(current.entry) }
}

export function toggleEntrySign(entry: string): string {
  return entry.startsWith('-') ? entry.slice(1) : `-${entry}`
}

function pressEquals(state: CalculatorState): CalculatorState {
  return state.kind === 'entering' ? settle(state) : state
}

function pressOperator(state: CalculatorState, operator: Operator): CalculatorState {
  if (state.kind === 'awaiting-right') return { ...state, pending: { ...state.pending, operator } }
  const settled = state.kind === 'entering' ? settle(state) : state
  if (settled.kind === 'failure') return settled
  const { value, formula } = settled
  return { kind: 'awaiting-right', pending: { left: value, formula, operator } }
}

/** A number that no calculation led to. */
export function resultOf(value: number): Result {
  return { kind: 'result', value, formula: { first: value, steps: [] } }
}

export function entryValue(entry: string): number {
  // Adding 0 turns -0 into 0.
  return Number(entry) + 0
}

/** Finishes the number being typed and the calculation that waits for it. */
function settle({ pending, entry }: Entering): Result | Failure {
  const right = entryValue(entry)
  if (!pending) return resultOf(right)

  const { left, operator } = pending
  const { first, steps } = pending.formula
  const formula = { first, steps: [...steps, { operator, operand: right }] }
  const result = calculate(left, operator, right)
  return result.ok
    ? { kind: 'result', value: result.value, formula }
    : { kind: 'failure', reason: result.reason, formula }
}
