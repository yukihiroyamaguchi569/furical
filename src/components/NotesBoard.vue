<script setup lang="ts">
import { computed } from 'vue'
import type { CalculationResult } from '../calc/calculate'
import { formatNumber } from '../calc/formatNumber'
import type { Note } from '../notes/notes'

const { notes, total } = defineProps<{
  notes: Note[]
  total: CalculationResult
  saveFailed: boolean
}>()

const cards = computed(() => notes.map(({ id, value }) => ({ id, text: formatNumber(value) })))
const totalText = computed(() => (total.ok ? formatNumber(total.value) : '計算できません'))
</script>

<template>
  <section class="board" aria-label="付箋">
    <header class="header">
      <h1 class="title">ふりかる</h1>
      <h2 class="total">
        全部
        <span class="sum" :style="{ '--chars': totalText.length }">{{ totalText }}</span>
      </h2>
    </header>
    <p v-if="saveFailed" class="warning" role="alert">
      保存できません。閉じると消えるおそれがあります。
    </p>
    <p v-if="cards.length === 0" class="empty">計算して「付箋に残す」を押すと、ここに並びます。</p>
    <ul v-else class="notes">
      <li v-for="{ id, text } in cards" :key="id" class="note">
        <span class="amount" :style="{ '--chars': text.length }">{{ text }}</span>
      </li>
    </ul>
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
  align-content: start;
  min-height: 0;
  margin: 0;
  padding: 0.25rem 0.75rem 1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  list-style: none;
}

.note {
  container-type: inline-size;
  padding: 0 0.75rem;
  border-radius: 0.125rem;
  line-height: 3.25rem;
  text-align: right;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
}

.amount {
  font-size: min(1.375rem, calc(100cqi / (var(--chars) * 0.65)));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
