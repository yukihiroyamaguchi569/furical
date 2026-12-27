import { describe, expect, it } from 'vitest'
import type { CalculatorKey } from '../calc/calculatorInput'
import { bodyValues, emptyBody, isBodyEmpty, pressBodyKey, type BodyState } from './bodyEntry'

const press = (state: BodyState, ...keys: CalculatorKey[]) => keys.reduce(pressBodyKey, state)

describe('pressBodyKey', () => {
  it.each<[CalculatorKey[], string]>([
    [['1', '7', '0'], '170'],
    [['0'], '0'],
    [['00'], '0'],
    [['0', '0'], '0'],
    [['0', '6'], '6'],
    [['1', '00'], '100'],
    [['decimalPoint', '9'], '0.9'],
    [['0', 'decimalPoint', '0', '5'], '0.05'],
    [['1', 'decimalPoint', 'decimalPoint', '5'], '1.5'],
    [['1', '2', '3', '4', '5', '6'], '12345'],
    [['1', '2', '3', '4', '00'], '1234'],
    [['1', '2', '3', 'decimalPoint', '4', '5', '6'], '123.45'],
    [['1', '7', 'backspace'], '1'],
    [['1', 'backspace', 'backspace'], ''],
    [['1', '7', 'clear'], ''],
    [['1', 'toggleSign', 'add', 'subtract', 'multiply', 'divide', '7'], '17'],
    [['toggleSign', 'divide'], ''],
  ])('after %j, the selected box has %j', (keys, entry) => {
    expect(press(emptyBody, ...keys)).toEqual({
      ...emptyBody,
      entries: { ...emptyBody.entries, height: entry },
    })
  })

  it('goes to the next box and from the last one to the first, and clears only one', () => {
    let state = press(emptyBody, '1', 'equals')
    expect(state.selected).toBe('weight')
    state = press(state, '2', 'equals')
    expect(state.selected).toBe('age')
    state = press(state, '3', 'equals')
    expect(state.selected).toBe('creatinine')
    state = press(state, '4', 'equals')
    expect(state.selected).toBe('height')
    expect(press(state, 'clear').entries).toEqual({
      height: '',
      weight: '2',
      age: '3',
      creatinine: '4',
    })
  })
})

describe('bodyValues', () => {
  it('reads what is typed, and tells an empty box from 0', () => {
    const entries = { height: '170.', weight: '0', age: '', creatinine: '0.9' }
    expect(bodyValues({ ...emptyBody, entries, sex: 'female' })).toEqual({
      height: 170,
      weight: 0,
      age: null,
      creatinine: 0.9,
      sex: 'female',
    })
  })
})

describe('isBodyEmpty', () => {
  it('is true only without any number and without the sex', () => {
    expect(isBodyEmpty(emptyBody)).toBe(true)
    expect(isBodyEmpty(press(emptyBody, 'equals'))).toBe(true)
    expect(isBodyEmpty(press(emptyBody, 'equals', '0'))).toBe(false)
    expect(isBodyEmpty({ ...emptyBody, sex: 'male' })).toBe(false)
  })
})
