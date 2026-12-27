<script setup lang="ts">
import { ref } from 'vue'
import { emptyBody, pressBodyKey } from './body/bodyEntry'
import BodyFields from './components/BodyFields.vue'
import BodyResults from './components/BodyResults.vue'
import CalculatorKeypad from './components/CalculatorKeypad.vue'

const state = ref(emptyBody)
</script>

<template>
  <div class="page">
    <BodyResults :state="state" @clear="state = emptyBody" />
    <section class="calculator" aria-label="からだの計算">
      <BodyFields
        :state="state"
        @select="state = { ...state, selected: $event }"
        @choose-sex="state = { ...state, sex: $event }"
      />
      <CalculatorKeypad mode="body" @press="state = pressBodyKey(state, $event)" />
    </section>
  </div>
</template>
