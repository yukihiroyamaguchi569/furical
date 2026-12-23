import { describe, expect, it } from 'vitest'
import { createFakeStorage } from './fakeStorage'
import type { Note } from './notes'
import { loadNotes, NOTES_KEY, saveNotes } from './notesStorage'

const notes = [
  { id: 'b', value: 0.3 },
  { id: 'a', value: -1200 },
]
const saved = JSON.stringify({ version: 1, notes })
const blocked = () => {
  throw new Error('SecurityError')
}

describe('saving and loading', () => {
  it('loads what was saved, in the same order', () => {
    const { getStorage, items } = createFakeStorage()
    expect(saveNotes(getStorage, notes)).toBe(true)
    expect(loadNotes(getStorage)).toEqual({ notes, canSave: true })
    expect(items()).toEqual({ 'furical:notes': saved })
  })

  it('loads notes with a name and notes saved before names existed', () => {
    const text =
      '{"version":1,"notes":[{"id":"b","value":2,"name":"昼ごはん"},{"id":"a","value":1}]}'
    const { getStorage, items } = createFakeStorage({ [NOTES_KEY]: text })
    const loaded = loadNotes(getStorage)
    expect(loaded.notes).toStrictEqual([
      { id: 'b', value: 2, name: '昼ごはん' },
      { id: 'a', value: 1 },
    ])
    saveNotes(getStorage, loaded.notes)
    expect(items()).toEqual({ [NOTES_KEY]: text })
  })

  it('loads the formula of a note, with every operator', () => {
    const withFormula: Note = {
      id: 'c',
      value: 5.5,
      name: '昼ごはん',
      formula: {
        first: -1 / 3,
        steps: [
          { operator: 'add', operand: 3 },
          { operator: 'subtract', operand: 0.5 },
          { operator: 'multiply', operand: -2 },
          { operator: 'divide', operand: 1e12 },
        ],
      },
    }
    const { getStorage } = createFakeStorage()
    saveNotes(getStorage, [withFormula, ...notes])
    expect(loadNotes(getStorage)).toStrictEqual({ notes: [withFormula, ...notes], canSave: true })
  })

  it('starts empty when nothing was saved', () => {
    const { getStorage, items } = createFakeStorage()
    expect(loadNotes(getStorage)).toEqual({ notes: [], canSave: true })
    expect(items()).toEqual({})
  })
})

describe('unreadable data', () => {
  it.each([
    'null',
    '"12 + 3"',
    '[]',
    '{"steps":[]}',
    '{"first":"12","steps":[]}',
    '{"first":1e999,"steps":[]}',
    '{"first":12}',
    '{"first":12,"steps":{}}',
    '{"first":12,"steps":[null]}',
    '{"first":12,"steps":[{"operand":3}]}',
    '{"first":12,"steps":[{"operator":"power","operand":3}]}',
    '{"first":12,"steps":[{"operator":"toString","operand":3}]}',
    '{"first":12,"steps":[{"operator":"add"}]}',
    '{"first":12,"steps":[{"operator":"add","operand":"3"}]}',
    '{"first":12,"steps":[{"operator":"add","operand":1e999}]}',
    '{"first":12,"steps":[{"operator":"add","operand":3},{"operator":"add","operand":null}]}',
  ])('moves all notes aside when a formula is %s', (formula) => {
    const text = `{"version":1,"notes":[{"id":"a","value":1},{"id":"b","value":2,"formula":${formula}}]}`
    const { getStorage, items } = createFakeStorage({ [NOTES_KEY]: text })
    expect(loadNotes(getStorage)).toEqual({ notes: [], canSave: true })
    expect(items()).toEqual({ 'furical:notes:broken-1': text })
  })

  it.each([
    '',
    '{"version":1,"notes":[',
    'null',
    '[]',
    '{"version":1}',
    '{"version":1,"notes":{}}',
    '{"notes":[]}',
    '{"version":2,"notes":[]}',
    '{"version":1,"notes":[null]}',
    '{"version":1,"notes":[{"id":"a"}]}',
    '{"version":1,"notes":[{"id":1,"value":1}]}',
    '{"version":1,"notes":[{"id":"a","value":"1"}]}',
    '{"version":1,"notes":[{"id":"a","value":1e999}]}',
    '{"version":1,"notes":[{"id":"a","value":1},{"id":"a","value":2}]}',
    '{"version":1,"notes":[{"id":"a","value":1,"name":1}]}',
    '{"version":1,"notes":[{"id":"a","value":1,"name":null}]}',
  ])('moves %j aside and starts empty', (text) => {
    const { getStorage, items } = createFakeStorage({ [NOTES_KEY]: text })
    expect(loadNotes(getStorage)).toEqual({ notes: [], canSave: true })
    expect(items()).toEqual({ 'furical:notes:broken-1': text })
  })

  it('does not overwrite data that was moved aside before', () => {
    const { getStorage, items } = createFakeStorage({
      [NOTES_KEY]: 'second',
      'furical:notes:broken-1': 'first',
    })
    loadNotes(getStorage)
    expect(items()).toEqual({
      'furical:notes:broken-1': 'first',
      'furical:notes:broken-2': 'second',
    })
  })

  it('leaves the data and forbids saving when it cannot be moved aside', () => {
    const { getStorage, fail, items } = createFakeStorage({ [NOTES_KEY]: 'broken' })
    fail('setItem')
    expect(loadNotes(getStorage)).toEqual({ notes: [], canSave: false })
    expect(items()).toEqual({ [NOTES_KEY]: 'broken' })
  })
})

describe('storage that throws', () => {
  it('forbids saving when the notes cannot be read', () => {
    const { getStorage, fail } = createFakeStorage({ [NOTES_KEY]: saved })
    fail('getItem')
    expect(loadNotes(getStorage)).toEqual({ notes: [], canSave: false })
    expect(loadNotes(blocked)).toEqual({ notes: [], canSave: false })
  })

  it('reports a failed save and keeps what was saved before', () => {
    const { getStorage, fail, items } = createFakeStorage({ [NOTES_KEY]: saved })
    fail('setItem')
    expect(saveNotes(getStorage, [])).toBe(false)
    expect(items()).toEqual({ [NOTES_KEY]: saved })
    expect(saveNotes(blocked, [])).toBe(false)
  })
})
