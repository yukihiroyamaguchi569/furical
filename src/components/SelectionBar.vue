<script setup lang="ts">
defineProps<{ names: string[]; totalText: string }>()
const emit = defineEmits<{ edit: []; remove: [] }>()
</script>

<template>
  <div class="bar">
    <button
      v-if="names.length === 1"
      type="button"
      class="edit"
      :aria-label="`選んだ付箋を修正する: ${names[0]}`"
      @click="emit('edit')"
    >
      修正
    </button>
    <p class="summary" role="status">
      <span class="count">選んだ {{ names.length }} 枚</span>{{ ' ' }}
      <span class="sum" :style="{ '--chars': totalText.length }">{{ totalText }}</span>
    </p>
    <button
      type="button"
      class="remove"
      :aria-label="`選んだ付箋を消す: ${names.join('、')}`"
      @click="emit('remove')"
    >
      消す
    </button>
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
  overflow: hidden;
  color: #fff;
  background: var(--ink);
}

.edit,
.remove {
  padding: 0 1rem;
  border: 0;
  font: inherit;
  font-size: 0.875rem;
  color: inherit;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

/* Away from the red one. */
.edit {
  border-right: 0.0625rem solid rgb(255 255 255 / 30%);
  font-weight: 700;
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

/* At the far end from the other button, and the only red one. */
.remove {
  font-weight: 700;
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
  margin: 0;
  line-height: 1.15;
  white-space: nowrap;
}

/* With more than one note there is no button on the left. */
.summary:first-child {
  margin-left: 1rem;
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
