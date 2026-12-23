import { computed, ref } from 'vue'
import type { Formula } from '../calc/formula'
import { addNote, pickNotes, removeNotes, renameNote, sumNotes, toggleId, type Note } from './notes'
import { loadNotes, saveNotes, type GetStorage } from './notesStorage'

/** The notes on the screen, saved after every change, and which are selected, never saved. */
export function useNotes(getStorage: GetStorage, createId: () => string) {
  const loaded = loadNotes(getStorage)
  const notes = ref<Note[]>(loaded.notes)
  const saveFailed = ref(false)
  const selectedIds = ref<ReadonlySet<string>>(new Set())

  function change(next: Note[]) {
    notes.value = next
    saveFailed.value = !loaded.canSave || !saveNotes(getStorage, notes.value)
  }

  function keep(value: number, formula: Formula) {
    const hasSteps = formula.steps.length > 0
    change(addNote(notes.value, { id: createId(), value, ...(hasSteps && { formula }) }))
  }

  function rename(id: string, name: string) {
    change(renameNote(notes.value, id, name))
  }

  function removeSelected() {
    change(removeNotes(notes.value, selectedIds.value))
    clearSelection()
  }

  function toggle(id: string) {
    selectedIds.value = toggleId(selectedIds.value, id)
  }

  function clearSelection() {
    selectedIds.value = new Set()
  }

  return {
    notes,
    total: computed(() => sumNotes(notes.value)),
    saveFailed,
    keep,
    rename,
    selectedIds,
    selectedTotal: computed(() => sumNotes(pickNotes(notes.value, selectedIds.value))),
    toggle,
    clearSelection,
    removeSelected,
  }
}
