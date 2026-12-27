<script setup lang="ts">
import { computed } from 'vue'
import { bmiClasses, formatFigure, type BodyFigures } from '../body/bodyFigures'
import ScaleBar from './ScaleBar.vue'

const { figures } = defineProps<{ figures: BodyFigures }>()

const labels = bmiClasses.map(({ name }) => name.replace(/[（）]/g, ''))
const bounds = bmiClasses.map(({ below }) => below).filter(Number.isFinite)

const limits = computed(() => [
  { name: 'やせ', weight: formatFigure(figures.underweightBelow), side: 'kg 未満' },
  { name: '肥満', weight: formatFigure(figures.obeseFrom), side: 'kg 以上' },
])
</script>

<template>
  <div class="standards">
    <p class="words">
      <span v-for="{ name, weight, side } in limits" :key="name" class="term"
        >{{ name }} <b>{{ weight ?? '—' }}</b><template v-if="weight">{{ side }}</template></span
      >
    </p>
    <ScaleBar :labels="labels" :bounds="bounds" :value="figures.bmi" />
    <p class="spoken">BMI の境目 {{ bounds.join('、') }}</p>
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
