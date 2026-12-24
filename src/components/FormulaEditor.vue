<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import { formatNumber } from '../calc/formatNumber'
import { editParts, editResult, type FormulaEdit } from '../calc/formulaEdit'

const { edit } = defineProps<{ edit: FormulaEdit }>()
const emit = defineEmits<{ select: [index: number]; cancel: []; confirm: [] }>()

const parts = computed(() => editParts(edit))
const answer = computed(() => {
  const result = editResult(edit)
  return result.ok ? formatNumber(result.value) : null
})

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
  <div class="editor" role="group" aria-label="式を直す">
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
      <button type="button" class="action" @click="emit('cancel')">やめる</button>
      <button
        type="button"
        class="action confirm"
        :disabled="answer === null"
        @click="emit('confirm')"
      >
        決定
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
  height: 2.75rem;
  padding: 0 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  white-space: nowrap;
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
  line-height: 3.5rem;
  text-align: right;
  white-space: nowrap;
}

.value {
  display: block;
  height: 3.5rem;
  font-size: min(3rem, calc(100cqi / (var(--chars) * 0.65)));
}

.failure {
  font-size: min(1.5rem, calc(100cqi / 7));
}
</style>
