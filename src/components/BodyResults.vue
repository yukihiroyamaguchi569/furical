<script setup lang="ts">
import { computed } from 'vue'
import { version } from '../../package.json'
import { bodyValues, isBodyEmpty, type BodyState, type BodyTopic } from '../body/bodyEntry'
import { bodyFigures, formatFigure } from '../body/bodyFigures'
import { formulaWidth } from '../calc/calculatorDisplay'
import BodyStandards from './BodyStandards.vue'

const { topic, state } = defineProps<{ topic: BodyTopic; state: BodyState }>()
const emit = defineEmits<{ clear: [] }>()

const figures = computed(() => bodyFigures(bodyValues(state)))
const results = computed(() => {
  const { bmi, bmiClass, standardWeight, egfr, gfrCategory, ccr } = figures.value
  const shown = {
    weight: [
      { name: 'BMI', value: bmi, unit: '', band: bmiClass },
      { name: '標準体重', value: standardWeight, unit: 'kg', band: null },
    ],
    kidney: [
      { name: 'eGFR', value: egfr, unit: 'mL/分/1.73㎡', band: gfrCategory?.code },
      { name: 'Ccr', value: ccr, unit: 'mL/分', band: null },
    ],
  }
  return shown[topic].map(({ value, ...result }) => ({
    ...result,
    text: formatFigure(value),
  }))
})
</script>

<template>
  <section class="board" aria-label="結果">
    <header class="header">
      <button type="button" class="clear" :disabled="isBodyEmpty(state)" @click="emit('clear')">
        全部消す
      </button>
      <h1 class="title">ふりかる</h1>
      <span class="version">{{ version }}</span>
    </header>
    <div class="contents">
      <dl class="results">
        <div v-for="{ name, text, unit, band } in results" :key="name" class="result">
          <dt class="name">
            {{ name }}
            <span v-if="band" class="band">{{ band }}</span>
          </dt>
          <dd v-if="text === null" class="figure none">—</dd>
          <dd v-else class="figure">
            <span class="value" :style="{ '--width': formulaWidth(text) }">{{ text }}</span>
            <span class="unit">{{ unit }}</span>
          </dd>
        </div>
      </dl>
      <BodyStandards :topic="topic" :figures="figures" />
    </div>
  </section>
</template>

<style scoped>
.board {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  height: 1.8125rem;
  padding: 0.75rem 1rem 0.5rem;
}

.title {
  margin: 0;
  font-size: 1rem;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.version {
  font-size: 0.6875rem;
  color: var(--ink-soft);
}

/* Far from the keys, because what it clears does not come back. */
.clear {
  height: 2.75rem;
  margin-right: 0.375rem;
  padding: 0 0.5rem;
  border: 0;
  font: inherit;
  font-size: 0.8125rem;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.1875rem;
  white-space: nowrap;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.clear:disabled {
  opacity: 0.4;
}

.clear:focus-visible {
  outline: 0.125rem solid var(--accent);
}

.contents {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 0.5rem;
  min-height: 0;
  padding: 0.25rem 0.75rem 0.75rem;
}

.results {
  display: grid;
  flex: 0 1 6.5rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  min-height: 0;
  margin: 0;
}

.result {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.125rem;
  padding: 0 0.875rem;
  border-radius: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  background: var(--panel);
}

.name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 1.25rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--ink-soft);
}

.band {
  padding: 0 0.5rem;
  border-radius: 1rem;
  font-size: 0.75rem;
  line-height: 1.25rem;
  color: var(--accent);
  background: var(--accent-soft);
}

.figure {
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
  height: 2.25rem;
  margin: 0;
  font-size: 1.875rem;
  line-height: 2.25rem;
}

.none {
  color: var(--ink-soft);
  opacity: 0.6;
}

/* As in the calculator, a long number shrinks to fit. The longest unit takes 5rem. */
.value {
  font-size: min(1em, calc((100cqi - 5rem) / var(--width)));
  font-weight: 600;
}

.unit {
  font-size: 0.75rem;
  color: var(--ink-soft);
}

@media (max-width: 374px) {
  .header {
    gap: 0.25rem;
  }

  .clear {
    margin-right: 0;
    padding: 0 0.25rem;
  }
}

/* On a low screen, the name goes beside the figure. */
@media (max-height: 700px) {
  .header {
    padding-bottom: 0.25rem;
  }

  .contents {
    gap: 0.25rem;
    padding: 0 0.75rem 0.125rem;
  }

  .results {
    flex-basis: 3.5rem;
    gap: 0.375rem;
  }

  .result {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.625rem;
  }

  .name {
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    height: auto;
    font-size: 0.75rem;
    line-height: 1.2;
  }

  .band {
    padding: 0;
    font-size: 0.6875rem;
    line-height: 1.2;
    background: none;
  }

  .figure {
    flex-direction: column;
    align-items: flex-end;
    gap: 0;
    height: auto;
    font-size: 1.375rem;
    line-height: 1.1;
  }

  .unit {
    font-size: 0.625rem;
  }
}
</style>
