<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { version } from '../../package.json'
import type { CalculationResult } from '../calc/calculate'
import { formatHundredths, formatNumber } from '../calc/formatNumber'
import { formatFormula } from '../calc/formula'
import { averageOf, type Note } from '../notes/notes'
import NoteCard from './NoteCard.vue'
import SelectionBar from './SelectionBar.vue'

/** While `editing`, the calculator changes the only selected note, and no note can be touched. */
const { notes, total, selectedIds, selectedTotal } = defineProps<{
  notes: Note[]
  total: CalculationResult
  saveFailed: boolean
  selectedIds: ReadonlySet<string>
  selectedTotal: CalculationResult
  editing: boolean
}>()
const emit = defineEmits<{
  toggle: [id: string]
  rename: [id: string, name: string]
  clearSelection: []
  editSelected: []
  removeSelected: []
}>()

const cards = computed(() =>
  notes.map(({ id, value, name = '', formula }) => ({
    id,
    name,
    text: formatNumber(value),
    formula: formula ? formatFormula(formula) : '',
    selected: selectedIds.has(id),
  })),
)
const selectedNames = computed(() =>
  cards.value.filter(({ selected }) => selected).map(({ name, text }) => name || text),
)
const totalText = computed(() => formatTotal(total))
const averageText = computed(() => {
  const average = averageOf(total, notes.length)
  return average === null ? null : formatHundredths(average)
})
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
      <span class="version">{{ version }}</span>
      <h2 ref="totalHeading" class="total" tabindex="-1">
        <span class="figure">
          合計 <span class="sum" :style="{ '--chars': totalText.length }">{{ totalText }}</span>
        </span>
        <span v-if="averageText !== null" class="figure average">
          {{ ' ' }}平均
          <span class="mean" :style="{ '--chars': averageText.length }">{{ averageText }}</span>
        </span>
      </h2>
    </header>
    <p v-if="saveFailed" class="warning" role="alert">
      保存できません。閉じると消えるおそれがあります。
    </p>
    <p v-if="cards.length === 0" class="empty">計算して「付箋に残す」を押すと、ここに並びます。</p>
    <ul v-else ref="list" class="notes">
      <NoteCard
        v-for="{ id, text, formula, name, selected } in cards"
        :key="id"
        :text="text"
        :formula="formula"
        :name="name"
        :selected="selected"
        :editing="editing && selected"
        :inert="editing || undefined"
        @toggle="emit('toggle', id)"
        @rename="emit('rename', id, $event)"
      />
    </ul>
    <p v-if="editing" class="editing-status" role="status">
      「<span class="target">{{ selectedNames[0] }}</span
      >」を直しています
    </p>
    <SelectionBar
      v-else-if="selectedIds.size > 0"
      :names="selectedNames"
      :total-text="selectedTotalText"
      @clear="emit('clearSelection')"
      @edit="emit('editSelected')"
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

.version {
  margin-left: -0.625rem;
  font-size: 0.6875rem;
  color: var(--ink-soft);
}

/* The average goes below the total when both do not fit on one line. */
.total {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: flex-end;
  column-gap: 0.75rem;
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  outline: none;
}

.total:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
}

.figure {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.average {
  gap: 0.375rem;
  font-size: 0.75rem;
  color: var(--ink-soft);
}

/* As in the calculator, a digit is at most 0.65em wide and a long number shrinks to fit. The rest of the header
   takes 9.5rem. */
.mean {
  font-size: min(1rem, calc((100cqi - 9.5rem) / (var(--chars) * 0.65)));
  white-space: nowrap;
}

.sum {
  font-size: min(1.5rem, calc((100cqi - 9.5rem) / (var(--chars) * 0.65)));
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

.editing-status {
  display: flex;
  margin: 0 1rem 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.25rem;
  white-space: nowrap;
  color: var(--accent);
}

.target {
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
