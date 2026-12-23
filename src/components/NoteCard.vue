<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue'
import { cleanName, MAX_NAME_LENGTH } from '../notes/notes'

const { name } = defineProps<{ text: string; name: string; selected: boolean }>()
const emit = defineEmits<{ toggle: []; rename: [name: string] }>()

const card = useTemplateRef('card')
const input = useTemplateRef('input')

/** The selection bar can appear over the pressed note, so bring the note back into view. */
async function toggle() {
  emit('toggle')
  await nextTick()
  card.value?.scrollIntoView({ block: 'nearest' })
}

/** Ends typing on Enter, but not on the Enter that confirms a Japanese conversion. */
function finishTyping(event: KeyboardEvent) {
  // Safari ends the composition before this event, and then only the key "Process" tells.
  const isConverting = event.isComposing || event.keyCode === 229
  if (!isConverting) input.value?.blur()
}

function saveName() {
  if (!input.value) return
  const next = cleanName(input.value.value)
  // When only spaces changed, the name stays the same and Vue would leave them in the box.
  input.value.value = next
  if (next !== name) emit('rename', next)
}
</script>

<template>
  <li ref="card" class="card" :class="{ selected }">
    <input
      ref="input"
      class="name"
      type="text"
      :value="name"
      placeholder="名前…"
      :aria-label="`${text} の名前`"
      :maxlength="MAX_NAME_LENGTH"
      autocomplete="off"
      enterkeyhint="done"
      @keydown.enter="finishTyping"
      @blur="saveName"
    />
    <button
      type="button"
      class="note"
      :aria-pressed="selected"
      :aria-label="`${name} ${text}`.trim()"
      @click="toggle"
    >
      <span class="amount" :style="{ '--chars': text.length }">{{ text }}</span>
    </button>
    <span v-if="selected" class="check" aria-hidden="true">✓</span>
  </li>
</template>

<style scoped>
.card {
  container-type: inline-size;
  position: relative;
  border-radius: 0.125rem;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
  scroll-margin: 0.375rem;
}

.card.selected {
  box-shadow: 0 0 0 0.125rem var(--accent);
}

.name,
.note {
  display: block;
  box-sizing: border-box;
  width: 100%;
  border: 0;
  border-radius: 0.125rem;
  font: inherit;
  color: inherit;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

/* iOS zooms into a text box below 16px. The screen turns selection off, which would block typing. */
.name {
  height: 2.25rem;
  margin: 0;
  padding: 0 0.75rem 0 1.125rem;
  font-size: 1rem;
  text-overflow: ellipsis;
  user-select: text;
  -webkit-user-select: text;
  -webkit-touch-callout: default;
  scroll-margin: 0.375rem;
}

.name::placeholder {
  color: var(--ink-soft);
  opacity: 0.7;
}

.name:focus {
  outline: none;
  background: #fff6d6;
  box-shadow: inset 0 -0.125rem var(--accent);
}

.note {
  height: 2.75rem;
  padding: 0 0.75rem;
  text-align: right;
}

.note:focus-visible {
  outline: 0.1875rem solid var(--accent);
}

.check {
  position: absolute;
  top: -0.25rem;
  left: -0.25rem;
  width: 1.25rem;
  border-radius: 50%;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.25rem;
  text-align: center;
  color: #fff;
  background: var(--accent);
  pointer-events: none;
}

.amount {
  font-size: min(1.375rem, calc((100cqi - 1.5rem) / (var(--chars) * 0.65)));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
