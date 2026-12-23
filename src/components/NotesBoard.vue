<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { CalculationResult } from '../calc/calculate'
import { formatNumber } from '../calc/formatNumber'
import type { Note } from '../notes/notes'
import SelectionBar from './SelectionBar.vue'

const { notes, total, selectedIds, selectedTotal } = defineProps<{
  notes: Note[]
  total: CalculationResult
  saveFailed: boolean
  selectedIds: ReadonlySet<string>
  selectedTotal: CalculationResult
}>()
const emit = defineEmits<{ toggle: [id: string]; clearSelection: []; removeSelected: [] }>()

const cards = computed(() =>
  notes.map(({ id, value }) => ({ id, text: formatNumber(value), selected: selectedIds.has(id) })),
)
const totalText = computed(() => formatTotal(total))
const selectedTotalText = computed(() => formatTotal(selectedTotal))

function formatTotal(result: CalculationResult): string {
  return result.ok ? formatNumber(result.value) : '計算できません'
}

const list = useTemplateRef('list')
const totalHeading = useTemplateRef('totalHeading')

// A new note is the first one, so show the top of the list.
watch(
  () => notes.length,
  (length, before) => {
    if (length > before && list.value) list.value.scrollTop = 0
  },
  { flush: 'post' },
)

/** The selection bar can appear over the pressed note, so bring the note back into view. */
async function toggleNote(id: string, event: MouseEvent) {
  const button = event.currentTarget
  emit('toggle', id)
  await nextTick()
  if (button instanceof HTMLElement) button.scrollIntoView({ block: 'nearest' })
}

/** The pressed button disappears, so move the focus on; a screen reader then reads the new total. */
async function removeSelected() {
  emit('removeSelected')
  await nextTick()
  totalHeading.value?.focus()
}
</script>

<template>
  <section class="board" aria-label="付箋">
    <header class="header">
      <h1 class="title">ふりかる</h1>
      <h2 ref="totalHeading" class="total" tabindex="-1">
        全部
        <span class="sum" :style="{ '--chars': totalText.length }">{{ totalText }}</span>
      </h2>
    </header>
    <p v-if="saveFailed" class="warning" role="alert">
      保存できません。閉じると消えるおそれがあります。
    </p>
    <p v-if="cards.length === 0" class="empty">計算して「付箋に残す」を押すと、ここに並びます。</p>
    <ul v-else ref="list" class="notes">
      <li v-for="{ id, text, selected } in cards" :key="id" class="card">
        <button type="button" class="note" :aria-pressed="selected" @click="toggleNote(id, $event)">
          <span class="amount" :style="{ '--chars': text.length }">{{ text }}</span>
          <span v-if="selected" class="check" aria-hidden="true">✓</span>
        </button>
      </li>
    </ul>
    <SelectionBar
      v-if="selectedIds.size > 0"
      :count="selectedIds.size"
      :total-text="selectedTotalText"
      @clear="emit('clearSelection')"
      @remove="removeSelected"
    />
  </section>
</template>

<style scoped>
.board {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.header {
  container-type: inline-size;
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding: 0.75rem 1rem 0.5rem;
}

.title {
  margin: 0;
  font-size: 1rem;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.total {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin: 0 0 0 auto;
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  outline: none;
}

.total:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
}

/* As in the calculator, a digit is at most 0.65em wide and a long number shrinks to fit. The rest of the header
   takes 8rem. */
.sum {
  font-size: min(1.5rem, calc((100cqi - 8rem) / (var(--chars) * 0.65)));
  white-space: nowrap;
}

.warning,
.empty {
  margin: 0 1rem 0.5rem;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.warning {
  color: #a1261b;
}

.empty {
  color: var(--ink-soft);
}

.notes {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
  flex: 1;
  align-content: start;
  min-height: 0;
  margin: 0;
  padding: 0.375rem 0.75rem 1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  list-style: none;
}

.card {
  container-type: inline-size;
}

.note {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  min-height: 3.25rem;
  padding: 0 0.75rem;
  border: 0;
  border-radius: 0.125rem;
  font: inherit;
  text-align: right;
  color: inherit;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
  scroll-margin: 0.375rem;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.note[aria-pressed='true'] {
  box-shadow: 0 0 0 0.125rem var(--accent);
}

.note:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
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
}

.amount {
  font-size: min(1.375rem, calc((100cqi - 1.5rem) / (var(--chars) * 0.65)));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
