<script setup lang="ts">
import type { Month } from '@/api'
import { shiftMonth } from '@/utils/dates'

const month = defineModel<Month>({ required: true })

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (value) month.value = value
}
</script>

<template>
  <div class="month-picker">
    <button
      class="btn btn-ghost"
      type="button"
      aria-label="Previous month"
      @click="month = shiftMonth(month, -1)"
    >
      ‹
    </button>
    <input class="input" type="month" aria-label="Month" :value="month" @change="onInput" />
    <button
      class="btn btn-ghost"
      type="button"
      aria-label="Next month"
      @click="month = shiftMonth(month, 1)"
    >
      ›
    </button>
  </div>
</template>

<style scoped>
.month-picker {
  display: flex;
  align-items: center;
  gap: 4px;
}

.btn {
  font-size: 1.25rem;
  line-height: 1;
}
</style>
