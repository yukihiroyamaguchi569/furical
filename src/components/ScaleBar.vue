<script setup lang="ts">
import { bandIndex, scalePosition } from '../body/scale'

/** There is a bound between two labels. The mark is a picture only, so the value must be told elsewhere. */
defineProps<{ name: string; labels: string[]; bounds: number[]; value: number | null }>()

/** The bands in words, for a screen reader. */
function describe(labels: string[], bounds: number[]): string {
  const from = ['', ...bounds.map((bound) => ` ${bound} 以上`)]
  const to = [...bounds.map((bound) => ` ${bound} 未満`), '']
  return labels.map((label, index) => `${label}${from[index]}${to[index]}`).join('、')
}
</script>

<template>
  <p class="spoken">{{ name }} の区分: {{ describe(labels, bounds) }}</p>
  <div class="scale" aria-hidden="true">
    <div class="row marks">
      <span
        v-if="value !== null"
        class="mark"
        :style="{ left: `${scalePosition(value, bounds) * 100}%` }"
      ></span>
    </div>
    <div class="bands">
      <span
        v-for="(label, index) in labels"
        :key="label"
        class="band"
        :class="{ current: value !== null && bandIndex(value, bounds) === index }"
        >{{ label }}</span
      >
    </div>
    <div class="row bounds">
      <span
        v-for="(bound, index) in bounds"
        :key="bound"
        class="bound"
        :style="{ left: `${((index + 1) / labels.length) * 100}%` }"
        >{{ bound }}</span
      >
    </div>
  </div>
</template>

<style scoped>
.spoken {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.row {
  position: relative;
}

.marks {
  height: 0.5rem;
}

/* A triangle that points at the bar. */
.mark {
  position: absolute;
  bottom: 0.0625rem;
  border: 0.375rem solid transparent;
  border-top-color: var(--ink);
  border-bottom: 0;
  transform: translateX(-50%);
}

.bands {
  display: flex;
  gap: 0.0625rem;
  border-radius: 0.375rem;
  overflow: hidden;
}

.band {
  flex: 1 1 0;
  min-width: 0;
  font-size: 0.6875rem;
  line-height: 1.25rem;
  text-align: center;
  white-space: nowrap;
  color: var(--ink-soft);
  background: var(--accent-soft);
}

.current {
  font-weight: 600;
  color: #fff;
  background: var(--accent);
}

.bounds {
  height: 0.875rem;
  font-size: 0.6875rem;
  line-height: 0.875rem;
  color: var(--ink-soft);
}

.bound {
  position: absolute;
  transform: translateX(-50%);
}

@media (max-width: 374px) {
  .band {
    font-size: 0.625rem;
  }
}

@media (max-height: 700px) {
  .band {
    line-height: 1rem;
  }

  .bounds {
    height: 0.75rem;
    line-height: 0.75rem;
  }
}
</style>
