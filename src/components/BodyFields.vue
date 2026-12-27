<script setup lang="ts">
import { topicFields, type BodyField, type BodyState, type BodyTopic } from '../body/bodyEntry'
import type { Sex } from '../body/bodyFigures'

defineProps<{ topic: BodyTopic; state: BodyState }>()
const emit = defineEmits<{ select: [field: BodyField]; chooseSex: [sex: Sex] }>()

const texts: Record<BodyField, { name: string; unit: string }> = {
  height: { name: '身長', unit: 'cm' },
  weight: { name: '体重', unit: 'kg' },
  age: { name: '年齢', unit: '歳' },
  creatinine: { name: 'クレアチニン', unit: 'mg/dL' },
}
const sexes: { sex: Sex; name: string }[] = [
  { sex: 'male', name: '男' },
  { sex: 'female', name: '女' },
]

function labelOf({ entries }: BodyState, field: BodyField): string {
  const { name, unit } = texts[field]
  return `${name} ${entries[field] ? entries[field] + unit : '未入力'}`
}
</script>

<template>
  <div class="fields">
    <template v-for="field in topicFields[topic]" :key="field">
      <div :class="field">
        <span class="name" aria-hidden="true">{{ texts[field].name }}</span>
        <button
          type="button"
          class="box entry"
          :aria-pressed="state.selected[topic] === field"
          :aria-label="labelOf(state, field)"
          @click="emit('select', field)"
        >
          {{ state.entries[field] }} <small class="unit">{{ texts[field].unit }}</small>
        </button>
      </div>
      <div v-if="field === 'age'" class="sex" role="group" aria-label="性別">
        <span class="name" aria-hidden="true">性別</span>
        <div class="box choices">
          <button
            v-for="choice in sexes"
            :key="choice.sex"
            type="button"
            class="choice"
            :aria-pressed="state.sex === choice.sex"
            @click="emit('chooseSex', choice.sex)"
          >
            {{ choice.name }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.name {
  display: block;
  margin: 0 0 0.125rem 0.125rem;
  font-size: 0.75rem;
  line-height: 1rem;
  color: var(--ink-soft);
}

.box {
  box-sizing: border-box;
  width: 100%;
  height: 2.75rem;
  border: 0.0625rem solid var(--ink-soft);
  border-radius: 0.5rem;
}

.entry,
.choice {
  font: inherit;
  color: inherit;
  background: transparent;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.entry {
  padding: 0 0.5rem;
  font-size: 1.125rem;
  text-align: right;
  white-space: nowrap;
}

.unit {
  font-size: 0.75rem;
  color: var(--ink-soft);
}

.entry[aria-pressed='true'] {
  border-color: var(--accent);
  font-weight: 600;
  color: #fff;
  background: var(--accent);
}

.entry[aria-pressed='true'] .unit {
  font-weight: 400;
  color: inherit;
}

.choices {
  display: flex;
  overflow: hidden;
}

.choice {
  flex: 1;
  padding: 0;
  border: 0;
  font-size: 1rem;
}

.choice + .choice {
  border-left: 0.0625rem solid var(--ink-soft);
}

.choice[aria-pressed='true'] {
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-soft);
}

.entry:focus-visible,
.choice:focus-visible {
  outline: 0.125rem solid var(--accent);
  outline-offset: 0.0625rem;
}

.choice:focus-visible {
  outline-offset: -0.1875rem;
}

@media (max-height: 700px) {
  .fields {
    gap: 0.25rem 0.375rem;
    margin-bottom: 0.5rem;
  }

  .name {
    margin-bottom: 0;
    font-size: 0.6875rem;
    line-height: 0.875rem;
  }

  .box {
    height: 2.25rem;
  }

  .number {
    padding: 0 0.375rem 0 0;
    font-size: 1rem;
  }
}
</style>
