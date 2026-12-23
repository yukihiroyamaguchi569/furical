<script setup lang="ts">
import { computed } from 'vue'
import { displayText, formulaText } from '../calc/calculatorDisplay'
import type { CalculatorState } from '../calc/calculatorInput'

const { state } = defineProps<{ state: CalculatorState }>()

const formula = computed(() => formulaText(state))
const value = computed(() => (state.kind === 'failure' ? null : displayText(state)))
</script>

<template>
  <div class="display">
    <p class="line formula" :style="{ '--chars': formula.length }">{{ formula }}</p>
    <output v-if="value !== null" class="line value" :style="{ '--chars': value.length }">{{
      value
    }}</output>
    <output v-else class="line failure">計算できません</output>
  </div>
</template>

<style scoped>
.display {
  container-type: inline-size;
  margin: 0 0.5rem 0.5rem;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.line {
  display: block;
  margin: 0;
  white-space: nowrap;
}

/* A digit is at most 0.65em wide, so a long line shrinks to fit instead of overflowing. */
.formula {
  height: 1.5rem;
  line-height: 1.5rem;
  font-size: min(1.125rem, calc(100cqi / (max(var(--chars), 1) * 0.65)));
  color: var(--ink-soft);
}

.value,
.failure {
  height: 3.5rem;
  line-height: 3.5rem;
  font-weight: 600;
}

.value {
  font-size: min(3rem, calc(100cqi / (var(--chars) * 0.65)));
}

.failure {
  font-size: 1.5rem;
}
</style>
