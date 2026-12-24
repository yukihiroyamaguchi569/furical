<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'

/** `name` and `formula` are empty when the note has none. */
const { text, formula, name, editing } = defineProps<{
  text: string
  formula: string
  name: string
  selected: boolean
  editing: boolean
}>()
const emit = defineEmits<{ toggle: [] }>()

const card = useTemplateRef('card')
const button = useTemplateRef('button')
const figures = useTemplateRef('figures')

const label = computed(() =>
  [name, formula && `${formula} =`, text].filter((part) => part !== '').join(' '),
)

/** The selection bar can appear over the pressed note, so bring the note back into view. */
async function toggle() {
  emit('toggle')
  await nextTick()
  card.value?.scrollIntoView({ block: 'nearest' })
}

watch(
  () => editing,
  (isEditing) => {
    if (!isEditing) return button.value?.focus()
    card.value?.scrollIntoView({ block: 'nearest' })
    // Where the list is lower than the note, the formula and the amount matter most.
    figures.value?.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' },
)
</script>

<template>
  <li ref="card" class="card" :class="{ selected, editing }">
    <button
      ref="button"
      type="button"
      class="note"
      :aria-pressed="selected"
      :aria-label="label"
      @click="toggle"
    >
      <span v-if="name" class="name">{{ name }}</span>
      <span ref="figures" class="figures">
        <span v-if="formula" class="note-formula">{{ formula }}</span>
        <span class="amount" :style="{ '--chars': text.length }">{{ text }}</span>
      </span>
    </button>
    <span v-if="selected && !editing" class="check" aria-hidden="true">✓</span>
  </li>
</template>

<style scoped>
.card {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  position: relative;
  border-radius: 0.125rem;
  background: var(--note);
  box-shadow: 0 0.125rem 0.25rem rgb(22 50 46 / 14%);
  scroll-margin: 0.375rem;
}

.card.selected {
  box-shadow: 0 0 0 0.125rem var(--accent);
}

.card.editing {
  outline: 0.125rem dashed var(--accent);
  outline-offset: 0.0625rem;
  box-shadow: none;
}

.note {
  box-sizing: border-box;
  width: 100%;
  border: 0;
  border-radius: 0.125rem;
  font: inherit;
  color: inherit;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  /* In a row with a taller note, the button fills the card and the amount stays at the bottom. */
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0 0.75rem;
}

.name {
  overflow: hidden;
  padding-left: 0.375rem;
  line-height: 2.25rem;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.figures {
  display: flex;
  flex-direction: column;
  margin-top: auto;
  text-align: right;
}

.note:focus-visible {
  outline: 0.1875rem solid var(--accent);
}

.check {
  position: absolute;
  top: -0.25rem;
  left: -0.25rem;
  width: 1.25rem;
  border-radius: 50%;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.25rem;
  text-align: center;
  color: #fff;
  background: var(--accent);
  pointer-events: none;
}

.note-formula {
  overflow: hidden;
  /* Moves into the space above the digits of the amount. */
  margin-bottom: -0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-soft);
}

.amount {
  line-height: 2.75rem;
  font-size: min(1.375rem, calc((100cqi - 1.5rem) / (var(--chars) * 0.65)));
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
