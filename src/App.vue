<script setup lang="ts">
import { ref } from 'vue'
import { initialState, pressKey, valueToKeep, type CalculatorState } from './calc/calculatorInput'
import CalculatorDisplay from './components/CalculatorDisplay.vue'
import CalculatorKeypad from './components/CalculatorKeypad.vue'
import NotesBoard from './components/NotesBoard.vue'
import type { GetStorage } from './notes/notesStorage'
import { useNotes } from './notes/useNotes'

const props = defineProps<{ getStorage: GetStorage; createId: () => string }>()

const state = ref<CalculatorState>(initialState)
const {
  notes,
  total,
  saveFailed,
  keep,
  rename,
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
</script>

<template>
  <main class="screen" @click="finishTyping">
    <NotesBoard
      :notes="notes"
      :total="total"
      :save-failed="saveFailed"
      :selected-ids="selectedIds"
      :selected-total="selectedTotal"
      @toggle="toggle"
      @rename="rename"
      @clear-selection="clearSelection"
      @remove-selected="removeSelected"
    />
    <section class="calculator" aria-label="電卓">
      <CalculatorDisplay :state="state" @keep="keepResult" />
      <CalculatorKeypad @press="state = pressKey(state, $event)" />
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
</style>
