<script setup lang="ts">
import { computed } from 'vue'

import type { BudgetSummary, CategorySummary } from '@/api'
import { formatCents, toCents } from '@/utils/money'

const props = defineProps<{ summary: BudgetSummary }>()

interface Row {
  id: number
  name: string
  color: string
  plannedCents: number
  spentCents: number
  remainingCents: number
  percent: number
  over: boolean
}

function toRow(category: CategorySummary): Row {
  const plannedCents = toCents(category.planned)
  const spentCents = toCents(category.spent)
  const remainingCents = plannedCents - spentCents
  return {
    id: category.category_id,
    name: category.name,
    color: category.color,
    plannedCents,
    spentCents,
    remainingCents,
    percent: plannedCents > 0 ? Math.min(100, (spentCents / plannedCents) * 100) : 100,
    over: remainingCents < 0,
  }
}

const rows = computed(() => props.summary.categories.map(toRow))
const plannedCents = computed(() => toCents(props.summary.planned_total))
const spentCents = computed(() => toCents(props.summary.spent_total))
const remainingCents = computed(() => plannedCents.value - spentCents.value)

function status(row: Row): string {
  if (row.plannedCents === 0) return 'Not planned'
  if (row.over) return `${formatCents(-row.remainingCents)} over`
  return `${formatCents(row.remainingCents)} left`
}
</script>

<template>
  <div class="progress">
    <div class="overview">
      <div>
        <span class="label">Spent</span>
        <strong data-testid="spent-total">{{ formatCents(spentCents) }}</strong>
        <span class="of">of {{ formatCents(plannedCents) }} planned</span>
      </div>
      <div :class="{ over: remainingCents < 0 }">
        <span class="label">{{ remainingCents < 0 ? 'Over plan by' : 'Left' }}</span>
        <strong data-testid="remaining-total">{{ formatCents(Math.abs(remainingCents)) }}</strong>
      </div>
    </div>

    <ul class="rows">
      <li v-for="row in rows" :key="row.id" class="row" :class="{ over: row.over }">
        <div class="row-head">
          <span class="swatch" :style="{ background: row.color }" />
          <span class="name">{{ row.name }}</span>
          <span class="status">{{ status(row) }}</span>
        </div>
        <div
          class="bar"
          role="progressbar"
          :aria-label="row.name"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="Math.round(row.percent)"
        >
          <span
            class="fill"
            :style="{ width: `${row.percent}%`, background: row.over ? undefined : row.color }"
          />
        </div>
        <div class="amounts">
          <template v-if="row.plannedCents > 0">
            {{ formatCents(row.spentCents) }} of {{ formatCents(row.plannedCents) }}
          </template>
          <template v-else>{{ formatCents(row.spentCents) }} spent</template>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.overview {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.overview > div {
  display: flex;
  flex-direction: column;
}

.overview > div:last-child {
  text-align: right;
}

.label,
.of {
  color: var(--text-muted);
  font-size: 0.875rem;
}

.overview strong {
  font-size: 1.5rem;
  font-variant-numeric: tabular-nums;
}

.overview .over strong,
.overview .over .label {
  color: var(--danger);
}

.rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

.row-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-weight: 500;
}

.status {
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.row.over .status {
  color: var(--danger);
  font-weight: 600;
}

.bar {
  height: 8px;
  margin: 6px 0 4px;
  overflow: hidden;
  border-radius: 4px;
  background: var(--surface-hover);
}

.fill {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: var(--danger);
  transition: width 0.3s;
}

.amounts {
  color: var(--text-muted);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
</style>
