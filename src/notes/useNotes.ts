import { computed, ref } from 'vue'
import { addNote, sumNotes, type Note } from './notes'
import { loadNotes, saveNotes, type GetStorage } from './notesStorage'

/** The notes on the screen, saved after every change. */
export function useNotes(getStorage: GetStorage, createId: () => string) {
  const loaded = loadNotes(getStorage)
  const notes = ref<Note[]>(loaded.notes)
  const saveFailed = ref(false)

  function keep(value: number) {
    notes.value = addNote(notes.value, { id: createId(), value })
    saveFailed.value = !loaded.canSave || !saveNotes(getStorage, notes.value)
  }

  return { notes, total: computed(() => sumNotes(notes.value)), saveFailed, keep }
}
