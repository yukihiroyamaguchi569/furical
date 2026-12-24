import { describe, expect, it } from 'vitest'
import { initialState, pressKey, valueToKeep, type CalculatorKey } from './calculatorInput'
import type { Formula } from './formula'
import {
  applyEdit,
  editParts,
  editResult,
  isEditKey,
  pressEditKey,
  selectNumber,
  startEdit,
  startStateEdit,
  type FormulaEdit,
} from './formulaEdit'

const digitKeys: CalculatorKey[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '00']
const keys: Record<string, CalculatorKey> = {
  '[00]': '00',
  '.': 'decimalPoint',
  C: 'clear',
  '⌫': 'backspace',
  '±': 'toggleSign',
  '+': 'add',
  '−': 'subtract',
  '×': 'multiply',
  '÷': 'divide',
  '=': 'equals',
}
for (const digit of digitKeys) keys[digit === '00' ? '[00]' : digit] = digit

function keysOf(sequence: string): CalculatorKey[] {
  return (sequence.match(/\[00\]|\S/g) ?? []).map((label) => {
    const key = keys[label]
    if (!key) throw new Error(`Unknown key: ${label}`)
    return key
  })
}

const stateOf = (sequence: string) => keysOf(sequence).reduce(pressKey, initialState)

/** The note that the calculator keeps after these keys. */
function noteOf(sequence: string): { value: number; formula: Formula } {
  const kept = valueToKeep(stateOf(sequence))
  if (!kept.ok) throw new Error(`Cannot be kept: ${sequence}`)
  return kept
}

const type = (edit: FormulaEdit, sequence: string) => keysOf(sequence).reduce(pressEditKey, edit)
const show = (edit: FormulaEdit) =>
  editParts(edit)
    .map(({ text }) => text)
    .join('')

/** (12 + 3) × 500, or 7,500. */
const lunch = startEdit(noteOf('12 + 3 × 500'))

describe('editParts', () => {
  it('starts with the first number selected', () => {
    expect(editParts(lunch)).toEqual([
      { kind: 'text', text: '(' },
      { kind: 'number', index: 0, text: '12', selected: true },
      { kind: 'text', text: ' + ' },
      { kind: 'number', index: 1, text: '3', selected: false },
      { kind: 'text', text: ') × ' },
      { kind: 'number', index: 2, text: '500', selected: false },
    ])
  })

  it('shows a value without a formula as one number', () => {
    expect(editParts(startEdit({ value: 1280 }))).toEqual([
      { kind: 'number', index: 0, text: '1,280', selected: true },
    ])
  })

  it('shows an untouched number rounded and a typed one as typed', () => {
    const edit = startEdit({
      value: 0,
      formula: { first: 1 / 3, steps: [{ operator: 'add', operand: 5 }] },
    })
    expect(show(type(selectNumber(edit, 1), '1234.50'))).toBe('0.333333333333 + 1,234.50')
  })
})

describe('selectNumber', () => {
  const selected = (edit: FormulaEdit) =>
    editParts(edit).flatMap((part) => (part.kind === 'number' && part.selected ? part.index : []))

  it.each([0, 1, 2])('selects only number %d', (index) => {
    expect(selected(selectNumber(lunch, index))).toEqual([index])
  })

  it.each([-1, 3, 0.5, NaN])('ignores %d', (index) => {
    expect(selectNumber(lunch, index)).toBe(lunch)
  })

  it('keeps what was typed, and goes on typing after coming back', () => {
    const typed = selectNumber(type(selectNumber(lunch, 1), '1.'), 2)
    expect(show(typed)).toBe('(12 + 1.) × 500')
    expect(show(type(selectNumber(typed, 1), '5'))).toBe('(12 + 1.5) × 500')
  })
})

describe('pressEditKey', () => {
  it.each([
    // An untouched number is like a result: the first digit starts a new number.
    ['4', '(12 + 4) × 500'],
    ['45', '(12 + 45) × 500'],
    ['[00]', '(12 + 0) × 500'],
    ['.5', '(12 + 0.5) × 500'],
    ['⌫', '(12 + 3) × 500'],
    ['±', '(12 + -3) × 500'],
    ['±±', '(12 + 3) × 500'],
    ['± 4', '(12 + 4) × 500'],
    ['C', '(12 + 0) × 500'],
    // A number being typed.
    ['4 [00]', '(12 + 400) × 500'],
    ['4 ±', '(12 + -4) × 500'],
    ['4 ⌫', '(12 + 0) × 500'],
    ['4 ⌫⌫', '(12 + 0) × 500'],
    ['45 ⌫', '(12 + 4) × 500'],
    ['45 C', '(12 + 0) × 500'],
    ['1.2.3', '(12 + 1.23) × 500'],
    ['123456789012', '(12 + 123,456,789,012) × 500'],
    ['1234567890123', '(12 + 123,456,789,012) × 500'],
    ['12345678901[00]', '(12 + 12,345,678,901) × 500'],
  ])('changes only the selected number: %s → %s', (sequence, expected) => {
    expect(show(type(selectNumber(lunch, 1), sequence))).toBe(expected)
  })

  it.each(['+', '−', '×', '÷', '='])('ignores %s', (label) => {
    expect(type(lunch, label)).toBe(lunch)
    const typing = type(lunch, '1.')
    expect(type(typing, label)).toBe(typing)
  })

  it('leaves the given edit as it was', () => {
    const copy = structuredClone(lunch)
    type(lunch, '45')
    expect(lunch).toEqual(copy)
  })
})

describe('isEditKey', () => {
  it('is true for the keys that change a number', () => {
    const editKeys: CalculatorKey[] = ['decimalPoint', 'clear', 'backspace', 'toggleSign']
    const allKeys = Object.values(keys)
    expect(new Set(allKeys.filter(isEditKey))).toEqual(new Set([...digitKeys, ...editKeys]))
  })
})

describe('editResult', () => {
  it.each([
    '1200',
    '12 + 3 × 500 =',
    '1 ÷ 3 × 3 =',
    '2 ÷ 3',
    '1 ÷ 3 = ± × 3 =',
    '1 ÷ 3 = ±',
    '0.1 + 0.2 =',
    '5 ± − 8 × 3 ± =',
    '5 − 5 = ±',
    '999999999999 × 999999999999 ÷ 7 =',
    '0.0000001 ÷ 3 =',
  ])('is what the calculator kept when nothing is changed: %s', (sequence) => {
    const note = noteOf(sequence)
    expect(editResult(startEdit(note))).toEqual({ ok: true, ...note })
  })

  it('is the value of a note without a formula', () => {
    const result = { ok: true, value: 0.3, formula: { first: 0.3, steps: [] } }
    expect(editResult(startEdit({ value: 0.3 }))).toEqual(result)
  })

  it('calculates again in the order typed, without precedence', () => {
    expect(editResult(type(selectNumber(lunch, 1), '8'))).toEqual({
      ok: true,
      value: 10000,
      formula: {
        first: 12,
        steps: [
          { operator: 'add', operand: 8 },
          { operator: 'multiply', operand: 500 },
        ],
      },
    })
  })

  it('does not round the numbers that were not touched', () => {
    const edit = startEdit(noteOf('1 ÷ 3 = ± × 2 ='))
    expect(editResult(type(selectNumber(edit, 1), '3'))).toEqual({
      ok: true,
      value: -1,
      formula: { first: -1 / 3, steps: [{ operator: 'multiply', operand: 3 }] },
    })
  })

  it.each([
    ['1.', 1],
    ['0 ±', 0],
    ['1.50 ±', -1.5],
  ])('reads %s as %d', (sequence, value) => {
    const edit = type(startEdit({ value: 7 }), sequence)
    expect(editResult(edit)).toEqual({ ok: true, value, formula: { first: value, steps: [] } })
  })

  it('fails on a division by 0, and recovers when typing goes on', () => {
    const zero = type(selectNumber(startEdit(noteOf('5 ÷ 2 + 1')), 1), '0')
    expect(editResult(zero)).toEqual({ ok: false, reason: 'divide-by-zero' })
    expect(editResult(type(zero, '.5'))).toMatchObject({ ok: true, value: 11 })
  })

  it('fails when the value is beyond the largest number', () => {
    const formula: Formula = { first: 1, steps: [{ operator: 'multiply', operand: 1e308 }] }
    const edit = type(startEdit({ value: 1e308, formula }), '9')
    expect(editResult(edit)).toEqual({ ok: false, reason: 'not-finite' })
  })
})

describe('editing the calculation on the screen', () => {
  /** Changes one number of the calculation, and goes on from there. */
  function edited(sequence: string, index: number, typed: string) {
    const state = stateOf(sequence)
    const edit = startStateEdit(state, index)
    if (!edit) throw new Error(`Nothing to edit: ${sequence}`)
    return applyEdit(state, type(edit, typed))
  }

  it.each<[before: string, index: number, typed: string, after: string]>([
    // An operator waits for its right number.
    ['12 +', 0, '20', '20 +'],
    ['12 + 3 ×', 1, '8', '12 + 8 ×'],
    // A number is being typed.
    ['12 + 3 × 50', 0, '20', '20 + 3 × 50'],
    ['12 + 3 × 50', 1, '8', '12 + 8 × 50'],
    ['12 + 3 × 1.', 1, '8', '12 + 8 × 1.'],
    ['12 + 3 × ±', 1, '8', '12 + 8 × ±'],
    ['12 + 3 × 50', 1, '±', '12 + 3 ± × 50'],
    // The number being typed is replaced as the others are, and can then be typed on.
    ['12 + 3 × 50', 2, '6', '12 + 3 × 6'],
    ['12 + 3 × 50', 2, '7.', '12 + 3 × 7.'],
    ['12 + 3 × 1.', 2, '±', '12 + 3 × 1. ±'],
    ['12 + 3 × 1. ±', 2, '±', '12 + 3 × 1.'],
    ['12 + 3 × 1.', 2, '±±', '12 + 3 × 1.'],
    ['12 + 3 × 50', 2, 'C', '12 + 3 × 0'],
    // After =, and after a calculation that went on from there.
    ['12 + 3 × 50 =', 2, '6', '12 + 3 × 6 ='],
    ['12 + 3 = × 50', 0, '20', '20 + 3 = × 50'],
    // A failed calculation can be mended.
    ['6 ÷ 0 =', 1, '2', '6 ÷ 2 ='],
    ['6 ÷ 0 +', 1, '2', '6 ÷ 2 ='],
    // Nothing is rounded in between.
    ['1 ÷ 3 ×', 1, '6', '1 ÷ 6 ×'],
  ])('%s, number %d changed with %s, is like %s', (before, index, typed, after) => {
    // A changed number is held as its value, so 3 ± and -3 are the same.
    expect(edited(before, index, typed)).toEqual(stateOf(after))
  })

  it.each(['12 + 3 ×', '12 + 3 × 1.', '12 + 3 × ±', '1 ÷ 3 × 7 =', '6 ÷ 0 ='])(
    'changes nothing when nothing was typed: %s',
    (sequence) => {
      expect(edited(sequence, 0, '')).toEqual(stateOf(sequence))
    },
  )

  it('goes on with the next keys, and is kept with the new formula', () => {
    const state = keysOf('0 =').reduce(pressKey, edited('12 + 3 × 5', 1, '8'))
    expect(valueToKeep(state)).toEqual(valueToKeep(stateOf('12 + 8 × 50 =')))
  })

  it.each(['', '5', '5 =', '12 + 3 = ±', '12 + 3 C'])('has nothing to edit after "%s"', (keys) => {
    expect(startStateEdit(stateOf(keys), 0)).toBeNull()
  })

  it('selects the pressed number, and leaves out an operator without a right number', () => {
    const edit = startStateEdit(stateOf('12 + 3 ×'), 1)
    expect(edit?.selected).toBe(1)
    expect(edit && show(edit)).toBe('12 + 3')
  })

  it.each([
    ['12 ÷ 3', 1, '0'],
    ['12 ÷ 3 +', 1, '0'],
    ['12 ÷ 3 =', 1, '0'],
    ['12 ÷ 3 + 5', 1, '0'],
  ])('changes nothing without an answer: %s, number %d changed with %s', (keys, index, typed) => {
    expect(edited(keys, index, typed)).toEqual(stateOf(keys))
  })
})
