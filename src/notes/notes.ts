import { calculate, type CalculationResult } from '../calc/calculate'

/** `name` is left out when the note has none. */
export type Note = { id: string; value: number; name?: string }

export const MAX_NAME_LENGTH = 20

/** Newest first. */
export function addNote(notes: Note[], note: Note): Note[] {
  return [note, ...notes]
}

/** The name as it is kept: without the spaces around it. */
export function cleanName(typed: string): string {
  return typed.trim()
}

/** An empty name takes the name away. */
export function renameNote(notes: Note[], id: string, typed: string): Note[] {
  const name = cleanName(typed)
  return notes.map((note) =>
    note.id === id ? { id, value: note.value, ...(name && { name }) } : note,
  )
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
