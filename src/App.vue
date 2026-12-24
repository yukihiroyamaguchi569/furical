<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import {
  initialState,
  pressKey,
  valueToKeep,
  type CalculatorKey,
  type CalculatorState,
} from './calc/calculatorInput'
import {
  applyEdit,
  editResult,
  pressEditKey,
  selectNumber,
  startEdit,
  startStateEdit,
  type FormulaEdit,
} from './calc/formulaEdit'
import CalculatorDisplay from './components/CalculatorDisplay.vue'
import CalculatorKeypad from './components/CalculatorKeypad.vue'
import FormulaEditor from './components/FormulaEditor.vue'
import NotesBoard from './components/NotesBoard.vue'
import type { Note } from './notes/notes'
import type { GetStorage } from './notes/notesStorage'
import { useNotes } from './notes/useNotes'

const props = defineProps<{ getStorage: GetStorage; createId: () => string }>()

const state = ref<CalculatorState>(initialState)
/**
 * The change to the selected note, or to the calculation on the screen when there is no `note`. The
 * note and `state` stay as they are until it is confirmed.
 */
const editing = ref<{ note?: Note; edit: FormulaEdit } | null>(null)
const calculator = useTemplateRef('calculator')
const {
  notes,
  total,
  saveFailed,
  keep,
  replace,
  selectedIds,
  selectedTotal,
  toggle,
  clearSelection,
  removeSelected,
} = useNotes(props.getStorage, props.createId)

/** iOS keeps the keyboard open when something other than a control is tapped. */
function finishTyping(event: MouseEvent) {
  const typing = document.activeElement
  if (typing instanceof HTMLInputElement && typing !== event.target) typing.blur()
}

function keepResult() {
  const result = valueToKeep(state.value)
  if (!result.ok) return
  keep(result.value, result.formula)
  state.value = initialState
}

function press(key: CalculatorKey) {
  if (editing.value) editing.value.edit = pressEditKey(editing.value.edit, key)
  else state.value = pressKey(state.value, key)
}

function editSelected() {
  const note = notes.value.find(({ id }) => selectedIds.value.has(id))
  if (note) editing.value = { note, edit: startEdit(note) }
}

function editNumber(index: number) {
  const edit = startStateEdit(state.value, index)
  if (edit) editing.value = { edit }
}

/** The pressed button disappears, so move the focus back to the number. A note does so itself. */
async function endEdit() {
  const ended = editing.value
  editing.value = null
  if (!ended || ended.note) return
  await nextTick()
  const numbers = calculator.value?.querySelectorAll<HTMLElement>('.number')
  numbers?.[ended.edit.selected]?.focus({ preventScroll: true })
}

function confirmEdit(name: string) {
  if (!editing.value) return
  const { note, edit } = editing.value
  const result = editResult(edit)
  if (!result.ok) return
  if (note) {
    replace(note.id, name, result.value, result.formula)
    clearSelection()
  } else {
    state.value = applyEdit(state.value, edit)
  }
  void endEdit()
}
</script>

<template>
  <main class="screen" @click="finishTyping">
    <NotesBoard
      :notes="notes"
      :total="total"
      :save-failed="saveFailed"
      :selected-ids="selectedIds"
      :selected-total="selectedTotal"
      :editing="editing?.note !== undefined"
      :blocked="editing !== null"
      @toggle="toggle"
      @edit-selected="editSelected"
      @remove-selected="removeSelected"
    />
    <section ref="calculator" class="calculator" :class="{ editing }" aria-label="電卓">
      <FormulaEditor
        v-if="editing"
        :note="editing.note"
        :edit="editing.edit"
        @select="editing.edit = selectNumber(editing.edit, $event)"
        @cancel="endEdit"
        @confirm="confirmEdit"
      />
      <CalculatorDisplay v-else :state="state" @keep="keepResult" @edit="editNumber" />
      <CalculatorKeypad :editing="editing !== null" @press="press" />
    </section>
  </main>
</template>

<style>
:root {
  --ink: #16322e;
  --ink-soft: #4d6964;
  --board: #dfeeea;
  --panel: #f8fcfb;
  --key: #e9f2ef;
  --accent: #0b6e61;
  --accent-soft: #c9e6df;
  --note: #ffe48a;
  font-family: system-ui, sans-serif;
  color: var(--ink);
  background: var(--board);
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
}

/* Only the notes in the first row scroll; the calculator keeps to the bottom. */
.screen {
  box-sizing: border-box;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  height: 100dvh;
  max-width: 30rem;
  margin: 0 auto;
  padding-top: env(safe-area-inset-top);
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.calculator {
  padding: 0.75rem max(0.75rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
  border-radius: 1.25rem 1.25rem 0 0;
  background: var(--panel);
  box-shadow: 0 -0.25rem 1.5rem rgb(22 50 46 / 10%);
}

.calculator.editing {
  box-shadow: 0 -0.1875rem var(--accent);
}
</style>
