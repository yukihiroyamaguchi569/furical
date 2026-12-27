<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { formatNumber } from '../calc/formatNumber'
import { editParts, editResult, type FormulaEdit } from '../calc/formulaEdit'
import { MAX_NAME_LENGTH, type Note } from '../notes/notes'

/** `note` is as it was before the edit. The calculation on the screen has none. */
const { note = undefined, edit } = defineProps<{ note?: Note; edit: FormulaEdit }>()
const emit = defineEmits<{ select: [index: number]; cancel: []; confirm: [name: string] }>()

const parts = computed(() => editParts(edit))
const answer = computed(() => {
  const result = editResult(edit)
  return result.ok ? formatNumber(result.value) : null
})

/** Not a v-model, which would miss a Japanese conversion still going on when 決定 is pressed. */
const name = ref(note?.name ?? '')
const nameInput = useTemplateRef('nameInput')
const label = computed(() =>
  note ? `「${note.name ?? formatNumber(note.value)}」を修正しています` : '式を修正しています',
)

/** Ends typing on Enter, but not on the Enter that confirms a Japanese conversion. */
function finishTyping(event: KeyboardEvent) {
  // Safari ends the composition before this event, and then only the key "Process" tells.
  const isConverting = event.isComposing || event.keyCode === 229
  if (!isConverting) nameInput.value?.blur()
}

const formula = useTemplateRef('formula')
const selectedChip = () => formula.value?.querySelector<HTMLElement>('[aria-pressed=true]')

onMounted(() => selectedChip()?.focus())

// A long formula scrolls, and typing can move the number to another line.
watch(
  () => edit,
  () => selectedChip()?.scrollIntoView({ block: 'nearest' }),
  { flush: 'post' },
)
</script>

<template>
  <div class="editor" role="group" :aria-label="label">
    <input
      v-if="note"
      ref="nameInput"
      :value="name"
      class="name"
      type="text"
      placeholder="名前…"
      aria-label="付箋の名前"
      :maxlength="MAX_NAME_LENGTH"
      autocomplete="off"
      enterkeyhint="done"
      @input="name = nameInput?.value ?? ''"
      @keydown.enter="finishTyping"
    />
    <div ref="formula" class="formula">
      <template v-for="(part, place) in parts" :key="place">
        <button
          v-if="part.kind === 'number'"
          type="button"
          class="chip"
          :aria-pressed="part.selected"
          :aria-label="`${part.index + 1} 番目の数 ${part.text}`"
          @click="emit('select', part.index)"
        >
          {{ part.text }}
        </button>
        <span v-else>{{ part.text }}</span>
      </template>
    </div>
    <div class="row">
      <button type="button" class="action" aria-label="やめる" @click="emit('cancel')">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <button
        type="button"
        class="action confirm"
        aria-label="決定"
        :disabled="answer === null"
        @click="emit('confirm', name)"
      >
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4.5 12.5l5 5L19.5 7" />
        </svg>
      </button>
      <div class="result">
        <output v-if="answer !== null" class="value" :style="{ '--chars': answer.length }">{{
          answer
        }}</output>
        <output v-else class="failure">計算できません</output>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor {
  margin: 0 0.5rem 0.5rem;
  font-variant-numeric: tabular-nums;
}

/*
 * Reaches into the padding above, because every line here is taken from the notes on a low screen.
 * iOS zooms into a text box below 16px. The screen turns selection off, which would block typing.
 */
.name {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 2.75rem;
  margin: -0.5rem 0 0;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 0.5rem;
  font: inherit;
  font-size: 1rem;
  color: inherit;
  background: #fff6d6;
  text-overflow: ellipsis;
  user-select: text;
  -webkit-user-select: text;
  -webkit-touch-callout: default;
}

.name::placeholder {
  color: var(--ink-soft);
  opacity: 0.7;
}

.name:focus {
  outline: none;
  box-shadow: inset 0 -0.125rem var(--accent);
}

/* Three lines of numbers, or fewer on a low screen, where the note must stay in view. */
.formula {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
  max-height: clamp(3.75rem, 100dvh - 34rem, 8rem);
  margin: 0 -0.25rem;
  padding: 0.25rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  font-size: 1.125rem;
  animation: arm 0.5s;
}

/*
 * The numbers appear where the formula of the calculator was, so the second tap of a double tap
 * must not select another one.
 */
@keyframes arm {
  0%,
  99% {
    pointer-events: none;
  }
}

.chip,
.action {
  border: 0.0625rem solid var(--ink-soft);
  border-radius: 0.5rem;
  font: inherit;
  color: inherit;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.chip {
  min-width: 2.75rem;
  height: 2.5rem;
  padding: 0 0.5rem;
}

.chip[aria-pressed='true'] {
  border-color: var(--accent);
  font-weight: 600;
  color: #fff;
  background: var(--accent);
}

.row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.action {
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 2.75rem;
  padding: 0;
}

.icon {
  width: 1.375rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.confirm {
  border-color: transparent;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
}

.confirm:disabled {
  opacity: 0.4;
}

.chip:focus-visible,
.action:focus-visible {
  outline: 0.125rem solid var(--accent);
  outline-offset: 0.0625rem;
}

/* As in the calculator, a digit is at most 0.65em wide and a long number shrinks to fit. */
.result {
  container-type: inline-size;
  flex: 1;
  font-weight: 600;
  line-height: 3rem;
  text-align: right;
  white-space: nowrap;
}

.value {
  display: block;
  height: 3rem;
  font-size: min(3rem, calc(100cqi / (var(--chars) * 0.65)));
}

.failure {
  font-size: min(1.5rem, calc(100cqi / 7));
}
</style>
