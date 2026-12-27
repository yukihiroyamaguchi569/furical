<script setup lang="ts">
import { computed } from 'vue'
import type { BodyTopic } from '../body/bodyEntry'
import { bmiClasses, formatFigure, gfrCategories, type BodyFigures } from '../body/bodyFigures'
import ScaleBar from './ScaleBar.vue'

const { topic, figures } = defineProps<{ topic: BodyTopic; figures: BodyFigures }>()

const boundsOf = (bands: { below: number }[]) =>
  bands.map(({ below }) => below).filter(Number.isFinite)
const scales = {
  weight: {
    name: 'BMI',
    labels: bmiClasses.map(({ name }) => name.replace(/[（）]/g, '')),
    bounds: boundsOf(bmiClasses),
  },
  kidney: {
    name: 'eGFR',
    labels: gfrCategories.map(({ code }) => code),
    bounds: boundsOf(gfrCategories),
  },
}
const scale = computed(() => scales[topic])

const limits = computed(() => [
  { name: 'やせ', weight: formatFigure(figures.underweightBelow), side: 'kg 未満' },
  { name: '肥満', weight: formatFigure(figures.obeseFrom), side: 'kg 以上' },
])
</script>

<template>
  <div class="standards">
    <p v-if="topic === 'kidney'" class="words">
      <span class="term"
        >GFR 区分 <b>{{ figures.gfrCategory?.name ?? '—' }}</b></span
      >
    </p>
    <p v-else class="words">
      <span v-for="{ name, weight, side } in limits" :key="name" class="term"
        >{{ name }} <b>{{ weight ?? '—' }}</b><template v-if="weight">{{ side }}</template></span
      >
    </p>
    <ScaleBar
      :labels="scale.labels"
      :bounds="scale.bounds"
      :value="topic === 'weight' ? figures.bmi : figures.egfr"
    />
    <p class="spoken">{{ scale.name }} の境目 {{ scale.bounds.join('、') }}</p>
  </div>
</template>

<style scoped>
.standards {
  position: relative;
  padding: 0.75rem 0.875rem 0.5rem;
  border-radius: 0.75rem;
  background: var(--panel);
}

.words {
  display: flex;
  justify-content: space-between;
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.25rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--ink-soft);
}

.term b {
  font-size: 1rem;
  font-weight: 600;
  color: var(--ink);
}

/* The bounds under the picture, for a screen reader. */
.spoken {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-height: 700px) {
  .standards {
    padding: 0.25rem 0.625rem 0.125rem;
  }

  .words {
    font-size: 0.75rem;
    line-height: 1rem;
  }

  .term b {
    font-size: 0.8125rem;
  }
}
</style>
