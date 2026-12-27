<script setup lang="ts">
import { computed, ref } from 'vue'
import { emptyBody } from './body/bodyEntry'
import BodyPage from './BodyPage.vue'
import CalculatorPage from './CalculatorPage.vue'
import PageSwitch, { pages, type Page } from './components/PageSwitch.vue'
import { swipeDirection, type Point } from './components/swipe'
import type { GetStorage } from './notes/notesStorage'

defineProps<{ getStorage: GetStorage; createId: () => string }>()

const page = ref<Page>('calculator')
const place = computed(() => pages.findIndex((choice) => choice.page === page.value))
const body = ref(emptyBody)
let swipeStart: Point | null = null

/** A second finger is a fast typist or a pinch. In a text box, a finger moves the cursor. */
function startSwipe({ touches, target }: TouchEvent) {
  const [finger] = touches
  const isSwipe = finger && touches.length === 1 && !(target instanceof HTMLInputElement)
  swipeStart = isSwipe ? { x: finger.clientX, y: finger.clientY } : null
}

function endSwipe(event: TouchEvent) {
  const [finger] = event.changedTouches
  if (!swipeStart || !finger) return
  const direction = swipeDirection(swipeStart, { x: finger.clientX, y: finger.clientY })
  swipeStart = null
  if (!direction) return
  // Without this, the key or note where the swipe started could be pressed.
  if (event.cancelable) event.preventDefault()
  finishTyping(event)
  const next = pages[place.value + (direction === 'left' ? 1 : -1)]
  if (next) page.value = next.page
}

/** iOS keeps the keyboard open when something other than a control is tapped. */
function finishTyping(event: Event) {
  const typing = document.activeElement
  if (typing instanceof HTMLInputElement && typing !== event.target) typing.blur()
}
</script>

<template>
  <main
    class="screen"
    @click="finishTyping"
    @touchstart.passive="startSwipe"
    @touchend="endSwipe"
    @touchcancel="swipeStart = null"
  >
    <PageSwitch :page="page" @show="page = $event" />
    <div class="pages" :style="{ '--place': place }">
      <CalculatorPage
        :get-storage="getStorage"
        :create-id="createId"
        :inert="page !== 'calculator'"
      />
      <BodyPage v-model="body" topic="weight" :inert="page !== 'weight'" />
      <BodyPage v-model="body" topic="kidney" :inert="page !== 'kidney'" />
    </div>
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
  --switch-width: 9.5rem;
  box-sizing: border-box;
  height: 100dvh;
  max-width: 30rem;
  margin: 0 auto;
  padding-top: env(safe-area-inset-top);
  position: relative;
  /* Not even a focus may scroll another page into view. Safari before 16 only knows hidden. */
  overflow: hidden;
  overflow: clip;
  /* Leaves the sideways moves to the swipe. */
  touch-action: pan-y pinch-zoom;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.pages {
  /* As wide as the shadow of the calculator, which must not reach the next page. */
  --between: 2rem;
  display: flex;
  gap: var(--between);
  height: 100%;
  transform: translateX(calc(var(--place) * (-100% - var(--between))));
  transition: transform 0.25s;
}

@media (max-width: 374px) {
  .screen {
    --switch-width: 8.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pages {
    transition: none;
  }
}

/* Only the notes in the first row scroll; the calculator keeps to the bottom. */
.page {
  display: grid;
  flex: none;
  grid-template-rows: minmax(0, 1fr) auto;
  width: 100%;
}

.calculator {
  padding: 0.75rem max(0.75rem, env(safe-area-inset-right))
    max(0.75rem, env(safe-area-inset-bottom)) max(0.75rem, env(safe-area-inset-left));
  border-radius: 1.25rem 1.25rem 0 0;
  background: var(--panel);
  box-shadow: 0 -0.25rem 1.5rem rgb(22 50 46 / 10%);
}
</style>
