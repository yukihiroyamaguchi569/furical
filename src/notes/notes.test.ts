import { describe, expect, it } from 'vitest'
import type { Formula } from '../calc/formula'
import {
  addNote,
  averageOf,
  pickNotes,
  removeNotes,
  renameNote,
  replaceValue,
  sumNotes,
  toggleId,
  withValue,
} from './notes'

const notesOf = (...values: number[]) => values.map((value, i) => ({ id: String(i), value }))

describe('addNote', () => {
  it('puts the new note first and leaves the given list as it was', () => {
    const before = notesOf(1, 2)
    const added = { id: 'new', value: 3 }
    expect(addNote(before, added)).toEqual([added, ...notesOf(1, 2)])
    expect(before).toEqual(notesOf(1, 2))
  })
})

describe('renameNote', () => {
  it.each([
    ['昼ごはん', '昼ごはん'],
    ['  昼 ごはん　', '昼 ごはん'],
    ['あ'.repeat(20), 'あ'.repeat(20)],
    ['あ'.repeat(21), 'あ'.repeat(20)],
  ])('names only this note: %j → %j', (typed, name) => {
    const before = notesOf(10, 20)
    expect(renameNote(before, '1', typed)).toEqual([before[0], { id: '1', value: 20, name }])
    expect(before).toEqual(notesOf(10, 20))
  })

  it.each(['', ' ', '　'])('takes the name away for %j', (typed) => {
    const named = renameNote(notesOf(10), '0', '昼ごはん')
    expect(renameNote(named, '0', typed)).toStrictEqual(notesOf(10))
  })

  it('keeps the formula when a name is given and taken away', () => {
    const formula: Formula = { first: 12, steps: [{ operator: 'add', operand: 3 }] }
    const before = [{ id: '0', value: 15, formula }]
    const named = renameNote(before, '0', '昼ごはん')
    expect(named).toStrictEqual([{ id: '0', value: 15, name: '昼ごはん', formula }])
    expect(renameNote(named, '0', '')).toStrictEqual(before)
  })

  it('changes nothing when the note is gone', () => {
    expect(renameNote(notesOf(10), 'gone', '昼ごはん')).toEqual(notesOf(10))
  })
})

describe('replaceValue', () => {
  const sum: Formula = { first: 12, steps: [{ operator: 'add', operand: 3 }] }
  const product: Formula = { first: 12, steps: [{ operator: 'multiply', operand: 3 }] }
  const before = [
    { id: 'a', value: 1 },
    { id: 'b', value: 15, name: '昼ごはん', formula: sum },
    { id: 'c', value: 15, formula: sum },
  ]

  it('keeps the id, the name and the order, leaving the given list as it was', () => {
    const copy = structuredClone(before)
    expect(replaceValue(before, 'b', 36, product)).toStrictEqual([
      before[0],
      { id: 'b', value: 36, name: '昼ごはん', formula: product },
      before[2],
    ])
    expect(before).toEqual(copy)
  })

  it('takes the formula away when only a number is left', () => {
    const plain = { first: 9, steps: [] }
    expect(replaceValue(before, 'b', 9, plain)[1]).toStrictEqual({
      id: 'b',
      value: 9,
      name: '昼ごはん',
    })
    expect(replaceValue(before, 'a', 9, plain)[0]).toStrictEqual({ id: 'a', value: 9 })
  })

  it('changes nothing when the note is gone', () => {
    expect(replaceValue(before, 'gone', 36, product)).toStrictEqual(before)
  })
})

describe('withValue', () => {
  it('makes a new note, with a formula only when it has steps', () => {
    const sum: Formula = { first: 12, steps: [{ operator: 'add', operand: 3 }] }
    expect(withValue({ id: 'a' }, 15, sum)).toStrictEqual({ id: 'a', value: 15, formula: sum })
    expect(withValue({ id: 'a' }, 5, { first: 5, steps: [] })).toStrictEqual({ id: 'a', value: 5 })
  })
})

describe('pickNotes', () => {
  it('returns the notes with these ids, in the order of the list', () => {
    expect(pickNotes(notesOf(10, 20, 30), new Set(['2', '0', 'unknown']))).toEqual([
      { id: '0', value: 10 },
      { id: '2', value: 30 },
    ])
    expect(pickNotes(notesOf(10), new Set())).toEqual([])
  })
})

describe('removeNotes', () => {
  it('returns the other notes in the same order, leaving the given list as it was', () => {
    const before = notesOf(10, 20, 30)
    expect(removeNotes(before, new Set(['1', 'unknown']))).toEqual([
      { id: '0', value: 10 },
      { id: '2', value: 30 },
    ])
    expect(before).toEqual(notesOf(10, 20, 30))
  })
})

describe('toggleId', () => {
  it('adds an id and takes it out again, leaving the given set as it was', () => {
    const before = new Set(['a'])
    const added = toggleId(before, 'b')
    expect(added).toEqual(new Set(['a', 'b']))
    expect(toggleId(added, 'a')).toEqual(new Set(['b']))
    expect(before).toEqual(new Set(['a']))
  })
})

describe('sumNotes', () => {
  it.each<[values: number[], expected: number]>([
    [[], 0],
    [[980], 980],
    [[0], 0],
    [[0.1, 0.2], 0.3],
    [Array<number>(10).fill(0.1), 1],
    [[1200, -220, 0.5], 980.5],
    [[5, -5], 0],
    [[999999999999, 999999999999], 1999999999998],
  ])('%j → %d', (values, value) => {
    expect(sumNotes(notesOf(...values))).toEqual({ ok: true, value })
  })

  it('fails when the sum overflows, even if a later note would bring it back', () => {
    const max = Number.MAX_VALUE
    expect(sumNotes(notesOf(max, max))).toEqual({ ok: false, reason: 'not-finite' })
    expect(sumNotes(notesOf(max, max, -max))).toEqual({ ok: false, reason: 'not-finite' })
  })
})

describe('averageOf', () => {
  it.each([
    [[980], 980],
    [[0.1, 0.2], 0.15],
    [[1, 2, 2], 1.7],
    [[-1, -2, -2], -1.7],
    [[5, -5], 0],
    [[1280, 600, 1430, 594], 976],
    [[7500, 594, 10], 2701],
    // The quotient is just below 1.15, but nearest to it as a number.
    [[3.4499999999999997, 0, 0], 1.1],
  ])('%j → %d', (values, average) => {
    expect(averageOf(sumNotes(notesOf(...values)), values.length)).toBe(average)
  })

  it('has none without notes or without a total', () => {
    expect(averageOf(sumNotes([]), 0)).toBeNull()
    expect(averageOf({ ok: false, reason: 'not-finite' }, 2)).toBeNull()
  })
})
