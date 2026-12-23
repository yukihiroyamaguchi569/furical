import { operators } from '../calc/calculate'
import type { Formula } from '../calc/formula'
import type { Note } from './notes'

/** Called for every access, because reading `localStorage` itself can throw. */
export type GetStorage = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** The app name is needed: on GitHub Pages all apps of one owner share the storage. */
export const NOTES_KEY = 'furical:notes'
const VERSION = 1

/** `canSave` is false when saving could destroy notes that were not read. */
export type LoadedNotes = { notes: Note[]; canSave: boolean }

export function loadNotes(getStorage: GetStorage): LoadedNotes {
  try {
    const text = getStorage().getItem(NOTES_KEY)
    if (text === null) return { notes: [], canSave: true }
    const notes = parseNotes(text)
    if (!notes) moveAside(getStorage(), text)
    return { notes: notes ?? [], canSave: true }
  } catch {
    return { notes: [], canSave: false }
  }
}

/** Returns whether the notes were saved. */
export function saveNotes(getStorage: GetStorage, notes: Note[]): boolean {
  try {
    getStorage().setItem(NOTES_KEY, JSON.stringify({ version: VERSION, notes }))
    return true
  } catch {
    return false
  }
}

/** Keeps unreadable data under the first free key, such as `furical:notes:broken-1`. */
function moveAside(storage: ReturnType<GetStorage>, text: string) {
  let number = 1
  while (storage.getItem(`${NOTES_KEY}:broken-${number}`) !== null) number++
  storage.setItem(`${NOTES_KEY}:broken-${number}`, text)
  storage.removeItem(NOTES_KEY)
}

function parseNotes(text: string): Note[] | null {
  const data = parseJson(text)
  if (!isRecord(data) || data.version !== VERSION || !Array.isArray(data.notes)) return null
  const notes: unknown[] = data.notes
  if (!notes.every(isNote)) return null
  const hasUniqueIds = new Set(notes.map(({ id }) => id)).size === notes.length
  return hasUniqueIds ? notes : null
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null
}

function isNote(data: unknown): data is Note {
  if (!isRecord(data)) return false
  const hasValidName = data.name === undefined || typeof data.name === 'string'
  const hasValidFormula = data.formula === undefined || isFormula(data.formula)
  return (
    hasValidName && hasValidFormula && typeof data.id === 'string' && Number.isFinite(data.value)
  )
}

function isFormula(data: unknown): data is Formula {
  return (
    isRecord(data) &&
    Number.isFinite(data.first) &&
    Array.isArray(data.steps) &&
    data.steps.every(isStep)
  )
}

function isStep(data: unknown): data is Formula['steps'][number] {
  if (!isRecord(data)) return false
  const { operator, operand } = data
  return operators.some((known) => known === operator) && Number.isFinite(operand)
}
