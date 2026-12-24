import { calculate, divideRounded, type CalculationResult } from '../calc/calculate'
import type { Formula } from '../calc/formula'

/** `name` is left out when the note has none, and `formula` when no calculation led to the value. */
export type Note = { id: string; value: number; name?: string; formula?: Formula }

export const MAX_NAME_LENGTH = 20

/** Newest first. */
export function addNote(notes: Note[], note: Note): Note[] {
  return [note, ...notes]
}

/** Gives a new or existing note this value. A formula without steps is left out. */
export function withValue(note: Omit<Note, 'value'>, value: number, formula: Formula): Note {
  const changed: Note = { ...note, value, formula }
  if (formula.steps.length === 0) delete changed.formula
  return changed
}

/** Replaces the value and the formula, and keeps the name and the place in the list. */
export function replaceValue(notes: Note[], id: string, value: number, formula: Formula): Note[] {
  return notes.map((note) => (note.id === id ? withValue(note, value, formula) : note))
}

/**
 * The name as it is kept: without the spaces around it, and cut to the longest allowed. A name box
 * lets a Japanese conversion that is still going on be longer than that.
 */
export function cleanName(typed: string): string {
  return [...typed.trim()].slice(0, MAX_NAME_LENGTH).join('')
}

/** An empty name takes the name away. */
export function renameNote(notes: Note[], id: string, typed: string): Note[] {
  const name = cleanName(typed)
  return notes.map((note) => {
    if (note.id !== id) return note
    const renamed: Note = { ...note, name }
    if (!name) delete renamed.name
    return renamed
  })
}

export function pickNotes(notes: Note[], ids: ReadonlySet<string>): Note[] {
  return notes.filter(({ id }) => ids.has(id))
}

export function removeNotes(notes: Note[], ids: ReadonlySet<string>): Note[] {
  return notes.filter(({ id }) => !ids.has(id))
}

/** Adds the id, or takes it out when it is already there. */
export function toggleId(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids)
  if (!next.delete(id)) next.add(id)
  return next
}

/** Adds in decimal, so 0.1 and 0.2 make 0.3. Fails once a sum is beyond the largest number. */
export function sumNotes(notes: Note[]): CalculationResult {
  return notes.reduce<CalculationResult>(
    (sum, { value }) => (sum.ok ? calculate(sum.value, 'add', value) : sum),
    { ok: true, value: 0 },
  )
}

/** The total per note, rounded to be read at a glance. Null without notes or without a total. */
export function averageOf(total: CalculationResult, count: number): number | null {
  return total.ok && count > 0 ? divideRounded(total.value, count) : null
}
