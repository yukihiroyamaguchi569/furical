<script lang="ts">
export type Page = 'calculator' | 'body'
</script>

<script setup lang="ts">
defineProps<{ page: Page }>()
const emit = defineEmits<{ show: [page: Page] }>()

const choices: { page: Page; name: string }[] = [
  { page: 'calculator', name: '電卓' },
  { page: 'body', name: 'からだ' },
]
</script>

<template>
  <div class="switch" role="group" aria-label="画面の切り替え">
    <button
      v-for="choice in choices"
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
/* Lies over the header of both pages, so it stays while they move. */
.switch {
  position: absolute;
  z-index: 1;
  top: calc(env(safe-area-inset-top) + 0.28125rem);
  left: 1rem;
  display: flex;
}

/* Taller than it looks, to be easy to press. */
.choice {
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
  padding: 0 0.625rem;
  border: 0.125rem solid var(--accent-soft);
  background: var(--accent-soft);
}

.choice:first-child .name {
  border-right: 0;
  border-radius: 0.625rem 0 0 0.625rem;
}

.choice:last-child .name {
  border-left: 0;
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
