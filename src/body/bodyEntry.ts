import type { CalculatorKey, DigitKey } from '../calc/calculatorInput'
import { isEditKey, type EditKey } from '../calc/formulaEdit'
import type { BodyValues, Sex } from './bodyFigures'

/** The boxes of each page, in the order of the key 次へ. The weight is the same on both. */
export const topicFields = {
  weight: ['height', 'weight'],
  kidney: ['age', 'weight', 'creatinine'],
} as const
export type BodyTopic = keyof typeof topicFields
export type BodyField = (typeof topicFields)[BodyTopic][number]

/** The keys change the selected field of the page. An entry is the text as typed, and '' when it is empty. */
export type BodyState = {
  entries: Record<BodyField, string>
  sex: Sex | null
  selected: Record<BodyTopic, BodyField>
}

/** The widest that fits the box on a narrow screen. */
const MAX_ENTRY_DIGITS = 5

export const emptyBody: BodyState = {
  entries: { height: '', weight: '', age: '', creatinine: '' },
  sex: null,
  selected: { weight: 'height', kidney: 'age' },
}

export function selectField(state: BodyState, topic: BodyTopic, field: BodyField): BodyState {
  return { ...state, selected: { ...state.selected, [topic]: field } }
}

/** Returns the state after one key press. The key = is 次へ here, and an operator does nothing. */
export function pressBodyKey(state: BodyState, topic: BodyTopic, key: CalculatorKey): BodyState {
  const field = state.selected[topic]
  if (key === 'equals') return selectField(state, topic, fieldAfter(topic, field))
  const entry = pressEntryKey(state.entries[field], key)
  return { ...state, entries: { ...state.entries, [field]: entry } }
}

function fieldAfter(topic: BodyTopic, field: BodyField): BodyField {
  const fields: readonly BodyField[] = topicFields[topic]
  return fields[fields.indexOf(field) + 1] ?? topicFields[topic][0]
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
