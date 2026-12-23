<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { cleanName, MAX_NAME_LENGTH } from '../notes/notes'

/** `name` and `formula` are empty when the note has none. */
const { text, formula, name, editing } = defineProps<{
  text: string
  formula: string
  name: string
  selected: boolean
  editing: boolean
}>()
const emit = defineEmits<{ toggle: []; rename: [name: string] }>()

const card = useTemplateRef('card')
const input = useTemplateRef('input')
const button = useTemplateRef('button')

const label = computed(() =>
  [name, formula && `${formula} =`, text].filter((part) => part !== '').join(' '),
)

/** The selection bar can appear over the pressed note, so bring the note back into view. */
async function toggle() {
  emit('toggle')
  await nextTick()
  card.value?.scrollIntoView({ block: 'nearest' })
}

watch(
  () => editing,
  (isEditing) => {
    if (!isEditing) return button.value?.focus()
    card.value?.scrollIntoView({ block: 'nearest' })
    // Where the list is lower than the note, the formula and the amount matter most.
    button.value?.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' },
)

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
  <li ref="card" class="card" :class="{ selected, editing }">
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
      ref="button"
      type="button"
      class="note"
      :aria-pressed="selected"
      :aria-label="label"
      @click="toggle"
    >
      <span v-if="formula" class="note-formula">{{ formula }}</span>
      <span class="amount" :style="{ '--chars': text.length }">{{ text }}</span>
    </button>
    <span v-if="selected && !editing" class="check" aria-hidden="true">✓</span>
  </li>
</template>

<style scoped>
.card {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  position: relative;
  border-radius: 0.125rem;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
  scroll-margin: 0.375rem;
}

.card.selected {
  box-shadow: 0 0 0 0.125rem var(--accent);
}

.card.editing {
  outline: 0.125rem dashed var(--accent);
  outline-offset: 0.0625rem;
  box-shadow: none;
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

/* In a row with a taller note, the button fills the card and the amount stays at the bottom. */
.note {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: flex-end;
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

.note-formula {
  overflow: hidden;
  /* Moves into the space above the digits of the amount. */
  margin-bottom: -0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-soft);
}

.amount {
  line-height: 2.75rem;
  font-size: min(1.375rem, calc((100cqi - 1.5rem) / (var(--chars) * 0.65)));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
