<script setup lang="ts">
defineProps<{ count: number; totalText: string }>()
const emit = defineEmits<{ clear: [] }>()
</script>

<template>
  <div class="bar">
    <button type="button" class="clear" aria-label="選択を解除" @click="emit('clear')">解除</button>
    <p class="summary" role="status">
      <span class="count">選んだ {{ count }} 枚</span>{{ ' ' }}
      <span class="sum" :style="{ '--chars': totalText.length }">{{ totalText }}</span>
    </p>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: stretch;
  gap: 0.75rem;
  height: 2.75rem;
  margin: 0 0.75rem 0.5rem;
  border-radius: 0.75rem;
  color: #fff;
  background: var(--ink);
}

.clear {
  padding: 0 1rem;
  border: 0;
  border-right: 0.0625rem solid rgb(255 255 255 / 30%);
  font: inherit;
  font-size: 0.875rem;
  color: inherit;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.clear:focus-visible {
  outline: 0.1875rem solid var(--note);
}

/* A long total wraps to a second line, where it has the whole width. */
.summary {
  container-type: inline-size;
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-content: center;
  align-items: baseline;
  column-gap: 0.75rem;
  margin: 0 0.75rem 0 0;
  line-height: 1.15;
  white-space: nowrap;
}

.count {
  font-size: 0.875rem;
}

.sum {
  font-size: min(1.25rem, calc(100cqi / (var(--chars) * 0.65)));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
