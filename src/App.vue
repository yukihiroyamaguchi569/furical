<script setup lang="ts">
import CalculatorPage from './CalculatorPage.vue'
import type { GetStorage } from './notes/notesStorage'

defineProps<{ getStorage: GetStorage; createId: () => string }>()

/** iOS keeps the keyboard open when something other than a control is tapped. */
function finishTyping(event: MouseEvent) {
  const typing = document.activeElement
  if (typing instanceof HTMLInputElement && typing !== event.target) typing.blur()
}
</script>

<template>
  <main class="screen" @click="finishTyping">
    <CalculatorPage :get-storage="getStorage" :create-id="createId" />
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
  --note: #ffe48a;
  font-family: system-ui, sans-serif;
  color: var(--ink);
  background: var(--board);
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
}

.screen {
  box-sizing: border-box;
  height: 100dvh;
  max-width: 30rem;
  margin: 0 auto;
  padding-top: env(safe-area-inset-top);
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* Only the notes in the first row scroll; the calculator keeps to the bottom. */
.page {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  height: 100%;
}

.calculator {
  padding: 0.75rem max(0.75rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
  border-radius: 1.25rem 1.25rem 0 0;
  background: var(--panel);
  box-shadow: 0 -0.25rem 1.5rem rgb(22 50 46 / 10%);
}
</style>
