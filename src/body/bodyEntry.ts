import type { CalculatorKey, DigitKey } from '../calc/calculatorInput'
import { isEditKey, type EditKey } from '../calc/formulaEdit'
import type { BodyValues, Sex } from './bodyFigures'

/** In the order of the key 次へ. */
export const bodyFields = ['height', 'weight', 'age', 'creatinine'] as const
export type BodyField = (typeof bodyFields)[number]

/** The keys change the selected field. An entry is the text as typed, and '' when it is empty. */
export type BodyState = {
  entries: Record<BodyField, string>
  sex: Sex | null
  selected: BodyField
}

/** The widest that fits the box on a narrow screen. */
const MAX_ENTRY_DIGITS = 5

export const emptyBody: BodyState = {
  entries: { height: '', weight: '', age: '', creatinine: '' },
  sex: null,
  selected: 'height',
}

/** Returns the state after one key press. The key = is 次へ here, and an operator does nothing. */
export function pressBodyKey(state: BodyState, key: CalculatorKey): BodyState {
  const { entries, selected } = state
  if (key === 'equals') return { ...state, selected: fieldAfter(selected) }
  return { ...state, entries: { ...entries, [selected]: pressEntryKey(entries[selected], key) } }
}

function fieldAfter(field: BodyField): BodyField {
  return bodyFields[bodyFields.indexOf(field) + 1] ?? bodyFields[0]
}

/** The keys that change the selected box. No figure of the body is negative. */
function isEntryKey(key: CalculatorKey): key is Exclude<EditKey, 'toggleSign'> {
  return isEditKey(key) && key !== 'toggleSign'
}

/** The keys that do something here. */
export function isBodyKey(key: CalculatorKey): boolean {
  return isEntryKey(key) || key === 'equals'
}

function pressEntryKey(entry: string, key: CalculatorKey): string {
  if (!isEntryKey(key)) return entry
  switch (key) {
    case 'clear':
      return ''
    case 'backspace':
      return entry.slice(0, -1)
    case 'decimalPoint':
      return entry.includes('.') ? entry : `${entry || '0'}.`
    default:
      return appendDigits(entry, key)
  }
}

/** Ignores the whole key when it does not fit, as the calculator does. */
function appendDigits(entry: string, digits: DigitKey): string {
  const next = entry === '' || entry === '0' ? String(Number(digits)) : entry + digits
  return next.replace('.', '').length > MAX_ENTRY_DIGITS ? entry : next
}

export function isBodyEmpty({ entries, sex }: BodyState): boolean {
  return sex === null && Object.values(entries).every((entry) => entry === '')
}

export function bodyValues({ entries, sex }: BodyState): BodyValues {
  return {
    height: entryValue(entries.height),
    weight: entryValue(entries.weight),
    age: entryValue(entries.age),
    creatinine: entryValue(entries.creatinine),
    sex,
  }
}

function entryValue(entry: string): number | null {
  return entry === '' ? null : Number(entry)
}
