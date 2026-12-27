<script setup lang="ts">
import { computed } from 'vue'
import { isBodyKey } from '../body/bodyEntry'
import type { CalculatorKey } from '../calc/calculatorInput'
import { isEditKey } from '../calc/formulaEdit'

type KeyButton = { key: CalculatorKey; text: string; label?: string; look?: string }

/** `edit` leaves only the keys that change a number. In `body`, the key = goes to the next box. */
type KeypadMode = 'calculate' | 'edit' | 'body'

const { mode } = defineProps<{ mode: KeypadMode }>()
const emit = defineEmits<{ press: [key: CalculatorKey] }>()

const equals: KeyButton = { key: 'equals', text: '=', label: '計算する', look: 'equals' }
const next: KeyButton = { key: 'equals', text: '次へ', label: '次の欄へ', look: 'equals next' }

const buttons = computed<KeyButton[]>(() => [
  { key: 'clear', text: 'C', look: 'edit' },
  { key: 'backspace', text: '⌫', label: '1文字消す', look: 'edit' },
  { key: 'toggleSign', text: '±', label: 'プラスとマイナスを切り替える', look: 'edit' },
  { key: 'divide', text: '÷', label: '割る', look: 'operator' },
  { key: '7', text: '7' },
  { key: '8', text: '8' },
  { key: '9', text: '9' },
  { key: 'multiply', text: '×', label: '掛ける', look: 'operator' },
  { key: '4', text: '4' },
  { key: '5', text: '5' },
  { key: '6', text: '6' },
  { key: 'subtract', text: '−', label: '引く', look: 'operator' },
  { key: '1', text: '1' },
  { key: '2', text: '2' },
  { key: '3', text: '3' },
  { key: 'add', text: '+', label: '足す', look: 'operator' },
  { key: '0', text: '0' },
  { key: '00', text: '00' },
  { key: 'decimalPoint', text: '.', label: '小数点', look: 'point' },
  mode === 'body' ? next : equals,
])
const clearLabels = {
  calculate: 'すべて消す',
  edit: '選んだ数を 0 にする',
  body: '選んだ欄を消す',
} satisfies Record<KeypadMode, string>
const isEnabled = {
  calculate: () => true,
  edit: isEditKey,
  body: isBodyKey,
} satisfies Record<KeypadMode, (key: CalculatorKey) => boolean>
</script>

<template>
  <div class="keypad">
    <button
      v-for="{ key, text, label, look } in buttons"
      :key="key"
      type="button"
      :class="['key', look]"
      :aria-label="key === 'clear' ? clearLabels[mode] : label"
      :disabled="!isEnabled[mode](key)"
      @click="emit('press', key)"
    >
      {{ text }}
    </button>
  </div>
</template>

<style scoped>
.keypad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
}

.key {
  height: clamp(3rem, 8dvh, 4.5rem);
  padding: 0;
  border: 0;
  border-radius: 0.75rem;
  font: inherit;
  font-size: 1.5rem;
  color: inherit;
  background: var(--key);
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.edit {
  color: var(--ink-soft);
  background: transparent;
}

.point,
.operator,
.equals {
  font-size: 2rem;
}

.next {
  font-size: 1.125rem;
  font-weight: 600;
}

.operator {
  color: var(--accent);
  background: var(--accent-soft);
}

.equals {
  color: #fff;
  background: var(--accent);
}

.key:active {
  transform: scale(0.95);
  filter: brightness(0.92);
}

.key:disabled {
  opacity: 0.4;
  transform: none;
  filter: none;
}

.key:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
}
</style>
