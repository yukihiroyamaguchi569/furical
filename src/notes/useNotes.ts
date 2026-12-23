import { computed, ref } from 'vue'
import { addNote, pickNotes, sumNotes, toggleId, type Note } from './notes'
import { loadNotes, saveNotes, type GetStorage } from './notesStorage'

/** The notes on the screen, saved after every change, and which are selected, never saved. */
export function useNotes(getStorage: GetStorage, createId: () => string) {
  const loaded = loadNotes(getStorage)
  const notes = ref<Note[]>(loaded.notes)
  const saveFailed = ref(false)
  const selectedIds = ref<ReadonlySet<string>>(new Set())

  function keep(value: number) {
    notes.value = addNote(notes.value, { id: createId(), value })
    saveFailed.value = !loaded.canSave || !saveNotes(getStorage, notes.value)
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
    selectedIds,
    selectedTotal: computed(() => sumNotes(pickNotes(notes.value, selectedIds.value))),
    toggle,
    clearSelection,
  }
}
