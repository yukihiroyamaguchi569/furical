import { describe, expect, it } from 'vitest'
import type { Formula } from '../calc/formula'
import { createFakeStorage } from './fakeStorage'
import { loadNotes } from './notesStorage'
import { useNotes } from './useNotes'

const sum: Formula = { first: 12, steps: [{ operator: 'add', operand: 3 }] }
const product: Formula = { first: 12, steps: [{ operator: 'multiply', operand: 3 }] }

function setUp() {
  const fake = createFakeStorage()
  let nextId = 1
  const board = useNotes(fake.getStorage, () => `id-${nextId++}`)
  board.keep(15, sum)
  board.keep(5, { first: 5, steps: [] })
  board.rename('id-1', '昼ごはん')
  return { fake, board }
}

describe('replacing the value of a note', () => {
  it('saves the change and updates the totals, keeping the selection', () => {
    const { fake, board } = setUp()
    board.toggle('id-1')
    board.replace('id-1', 36, product)
    const expected = [
      { id: 'id-2', value: 5 },
      { id: 'id-1', value: 36, name: '昼ごはん', formula: product },
    ]
    expect(board.notes.value).toStrictEqual(expected)
    expect(loadNotes(fake.getStorage).notes).toStrictEqual(expected)
    expect(board.total.value).toEqual({ ok: true, value: 41 })
    expect(board.selectedTotal.value).toEqual({ ok: true, value: 36 })
  })

  it('tells when saving fails, keeping the change on the screen, and when it works again', () => {
    const { fake, board } = setUp()
    const saved = fake.items()
    fake.fail('setItem')
    board.replace('id-1', 36, product)
    expect(board.saveFailed.value).toBe(true)
    expect(board.notes.value[1]?.value).toBe(36)
    expect(fake.items()).toEqual(saved)

    fake.recover('setItem')
    board.replace('id-1', 15, sum)
    expect(board.saveFailed.value).toBe(false)
  })
})
