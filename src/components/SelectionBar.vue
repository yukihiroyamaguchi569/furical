<script setup lang="ts">
defineProps<{ names: string[]; totalText: string }>()
const emit = defineEmits<{ edit: []; remove: [] }>()
</script>

<template>
  <div class="bar">
    <p class="summary" role="status">
      <span class="count">選んだ {{ names.length }} 枚</span>{{ ' ' }}
      <span class="sum" :style="{ '--chars': totalText.length }">{{ totalText }}</span>
    </p>
    <button
      v-if="names.length === 1"
      type="button"
      class="edit"
      :aria-label="`選んだ付箋を修正する: ${names[0]}`"
      @click="emit('edit')"
    >
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M4 20l1-4.5L16.3 4.2a1.7 1.7 0 0 1 2.4 0l1.1 1.1a1.7 1.7 0 0 1 0 2.4L8.5 19zM14 6.5l3.5 3.5"
        />
      </svg>
    </button>
    <button
      type="button"
      class="remove"
      :aria-label="`選んだ付箋を消す: ${names.join('、')}`"
      @click="emit('remove')"
    >
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: stretch;
  height: 2.75rem;
  margin: 0 0.75rem 0.5rem;
  border-radius: 0.75rem;
  overflow: hidden;
  color: #fff;
  background: var(--ink);
}

.edit,
.remove {
  display: grid;
  place-items: center;
  width: 3.5rem;
  padding: 0;
  border: 0;
  color: inherit;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.icon {
  width: 1.375rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.edit {
  background: var(--accent);
  animation: arm-edit 0.5s;
}

/* As with the red button, the second tap of a double tap on a note must not start an edit. */
@keyframes arm-edit {
  0%,
  99% {
    pointer-events: none;
  }
}

/* At the end, and the only red one. */
.remove {
  background: #b3392c;
  animation: arm 0.5s;
}

/* The bar can appear under the finger, so the second tap of a double tap must not delete. */
@keyframes arm {
  0%,
  99% {
    visibility: hidden;
  }
}

.edit:focus-visible,
.remove:focus-visible {
  outline: 0.1875rem solid var(--note);
  outline-offset: -0.1875rem;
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
  margin: 0 0.75rem 0 1rem;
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
