<script setup lang="ts">
import {
  emptyBody,
  pressBodyKey,
  selectField,
  type BodyState,
  type BodyTopic,
} from './body/bodyEntry'
import BodyFields from './components/BodyFields.vue'
import BodyResults from './components/BodyResults.vue'
import CalculatorKeypad from './components/CalculatorKeypad.vue'

/** Both pages have the same state, so the weight is entered once. */
defineProps<{ topic: BodyTopic }>()
const state = defineModel<BodyState>({ required: true })
</script>

<template>
  <div class="page">
    <BodyResults :topic="topic" :state="state" @clear="state = emptyBody" />
    <section class="calculator" :aria-label="topic === 'weight' ? '体重の計算' : '腎機能の計算'">
      <BodyFields
        :topic="topic"
        :state="state"
        @select="state = selectField(state, topic, $event)"
        @choose-sex="state = { ...state, sex: $event }"
      />
      <CalculatorKeypad mode="body" @press="state = pressBodyKey(state, topic, $event)" />
    </section>
  </div>
</template>
