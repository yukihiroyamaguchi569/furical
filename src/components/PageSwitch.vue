<script lang="ts">
/** In the order of the swipe. */
export const pages = [
  { page: 'calculator', name: '電卓' },
  { page: 'weight', name: '体重' },
  { page: 'kidney', name: '腎機能' },
] as const
export type Page = (typeof pages)[number]['page']
</script>

<script setup lang="ts">
defineProps<{ page: Page }>()
const emit = defineEmits<{ show: [page: Page] }>()
</script>

<template>
  <div class="switch" role="group" aria-label="画面の切り替え">
    <button
      v-for="choice in pages"
      :key="choice.page"
      type="button"
      class="choice"
      :aria-pressed="choice.page === page"
      @click="emit('show', choice.page)"
    >
      <span class="name">{{ choice.name }}</span>
    </button>
  </div>
</template>

<style scoped>
/* Lies over the header of every page, so it stays while they move. */
.switch {
  position: absolute;
  z-index: 1;
  top: calc(env(safe-area-inset-top) + 0.28125rem);
  left: 1rem;
  display: flex;
  width: var(--switch-width);
}

/* Taller than it looks, to be easy to press. */
.choice {
  flex: auto;
  height: 2.75rem;
  padding: 0;
  border: 0;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.625rem;
  white-space: nowrap;
  color: var(--ink-soft);
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.name {
  display: block;
  border: solid var(--accent-soft);
  border-width: 0.125rem 0;
  background: var(--accent-soft);
}

.choice:first-child .name {
  border-left-width: 0.125rem;
  border-radius: 0.625rem 0 0 0.625rem;
}

.choice:last-child .name {
  border-right-width: 0.125rem;
  border-radius: 0 0.625rem 0.625rem 0;
}

.choice[aria-pressed='true'] .name {
  color: #fff;
  background: var(--accent);
}

.choice:focus-visible {
  outline: 0.125rem solid var(--accent);
}
</style>
