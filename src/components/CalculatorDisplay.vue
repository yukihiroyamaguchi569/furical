<script setup lang="ts">
import { computed } from 'vue'
import { displayText, shownParts } from '../calc/calculatorDisplay'
import { valueToKeep, type CalculatorState } from '../calc/calculatorInput'

const { state } = defineProps<{ state: CalculatorState }>()
const emit = defineEmits<{ keep: []; edit: [index: number] }>()

const parts = computed(() => shownParts(state))
const formulaLength = computed(() => parts.value.reduce((sum, { text }) => sum + text.length, 0))
const value = computed(() => (state.kind === 'failure' ? null : displayText(state)))
const canKeep = computed(() => valueToKeep(state).ok)
</script>

<template>
  <div class="display">
    <p class="line formula" :style="{ '--chars': formulaLength }">
      <bdi dir="ltr"
        ><template v-for="(part, place) in parts" :key="place"
          ><button
            v-if="part.kind === 'number'"
            type="button"
            class="number"
            :aria-label="`${part.text} を修正する`"
            @click="emit('edit', part.index)"
          >
            {{ part.text }}</button
          ><template v-else>{{ part.text }}</template></template
        ></bdi
      >
    </p>
    <div class="row">
      <button type="button" class="keep" :disabled="!canKeep" @click="emit('keep')">
        付箋に<br />残す
      </button>
      <div class="result">
        <output v-if="value !== null" class="line value" :style="{ '--chars': value.length }">{{
          value
        }}</output>
        <output v-else class="line failure">計算できません</output>
      </div>
    </div>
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

.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.result {
  container-type: inline-size;
  flex: 1;
}

.keep {
  /* Above the room that the formula takes. */
  position: relative;
  padding: 0.375rem 0.75rem;
  border: 0;
  border-radius: 0.125rem;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.3;
  color: inherit;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  animation: arm 0.5s;
}

/*
 * This button takes the place of やめる when an edit ends, so the second tap of a double tap must
 * not keep a note.
 */
@keyframes arm {
  0%,
  99% {
    pointer-events: none;
  }
}

.keep:active {
  transform: scale(0.95);
}

.keep:disabled {
  opacity: 0.4;
  transform: none;
}

.keep:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
}

/*
 * A digit is at most 0.65em wide, so a long line shrinks to fit instead of overflowing.
 * A formula stops shrinking at 0.75rem. The right-to-left direction then cuts off its left end,
 * the oldest part, with an ellipsis; the bdi element keeps the formula itself left to right.
 */
.formula {
  position: relative;
  overflow: hidden;
  text-overflow: ellipsis;
  direction: rtl;
  height: 1.5rem;
  /* Room for the buttons, over the lines around and without moving them. */
  margin: -0.625rem 0;
  padding: 0.625rem 0;
  line-height: 1.5rem;
  font-size: clamp(0.75rem, calc(100cqi / (max(var(--chars), 1) * 0.65)), 1.25rem);
  color: var(--ink-soft);
}

/* Looks like plain text. */
.number {
  position: relative;
  padding: 0;
  border: 0;
  font: inherit;
  color: inherit;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

/* Reaches beyond the text, to be easy to press. A margin would move the ellipsis over the text. */
.number::after {
  position: absolute;
  inset: -0.625rem -0.375rem;
  content: '';
}

.number:focus-visible {
  outline: 0.125rem solid var(--accent);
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
