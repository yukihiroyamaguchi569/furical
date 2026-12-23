<script setup lang="ts">
import { ref } from 'vue'
import { initialState, pressKey, type CalculatorState } from './calc/calculatorInput'
import CalculatorDisplay from './components/CalculatorDisplay.vue'
import CalculatorKeypad from './components/CalculatorKeypad.vue'

const state = ref<CalculatorState>(initialState)
</script>

<template>
  <main class="screen">
    <h1 class="title">ふりかる</h1>
    <section class="calculator" aria-label="電卓">
      <CalculatorDisplay :state="state" />
      <CalculatorKeypad @press="state = pressKey(state, $event)" />
    </section>
  </main>
</template>

<style>
:root {
  --ink: #16322e;
  --ink-soft: #4d6964;
  --board: #dfeeea;
  --panel: #f8fcfb;
  --key: #e9f2ef;
  --accent: #0b6e61;
  --accent-soft: #c9e6df;
  font-family: system-ui, sans-serif;
  color: var(--ink);
  background: var(--board);
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
}

/* The first row is the space for sticky notes; the calculator keeps to the bottom. */
.screen {
  box-sizing: border-box;
  display: grid;
  grid-template-rows: 1fr auto;
  height: 100dvh;
  max-width: 30rem;
  margin: 0 auto;
  padding-top: env(safe-area-inset-top);
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.title {
  margin: 0;
  padding: 0.75rem 1rem;
  font-size: 1rem;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.calculator {
  padding: 0.75rem max(0.75rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
  border-radius: 1.25rem 1.25rem 0 0;
  background: var(--panel);
  box-shadow: 0 -0.25rem 1.5rem rgb(22 50 46 / 10%);
}
</style>
