import { describe, expect, it } from 'vitest'
import { addNote, sumNotes } from './notes'

const notesOf = (...values: number[]) => values.map((value, i) => ({ id: String(i), value }))

describe('addNote', () => {
  it('puts the new note first and leaves the given list as it was', () => {
    const before = notesOf(1, 2)
    const added = { id: 'new', value: 3 }
    expect(addNote(before, added)).toEqual([added, ...notesOf(1, 2)])
    expect(before).toEqual(notesOf(1, 2))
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
