<script setup lang="ts">
import { ArcElement, Chart as ChartJS, Tooltip, type ChartOptions } from 'chart.js'
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'

import type { CategoryTotal } from '@/utils/expenses'
import { formatCents } from '@/utils/money'

ChartJS.register(ArcElement, Tooltip)

const props = defineProps<{ totals: CategoryTotal[] }>()

const percent = new Intl.NumberFormat('pl-PL', { style: 'percent', maximumFractionDigits: 0 })

function surfaceColor(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()
  return value || '#ffffff'
}

const data = computed(() => ({
  labels: props.totals.map((item) => item.name),
  datasets: [
    {
      data: props.totals.map((item) => item.cents / 100),
      backgroundColor: props.totals.map((item) => item.color),
      borderColor: surfaceColor(),
      borderWidth: 2,
      hoverOffset: 6,
    },
  ],
}))

const options: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '62%',
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (context) => ` ${formatCents(Math.round(Number(context.raw) * 100))}`,
      },
    },
  },
}
</script>

<template>
  <div class="expense-chart">
    <div class="chart" role="img" aria-label="Expenses by category">
      <Doughnut :data="data" :options="options" />
    </div>
    <ul class="legend">
      <li v-for="item in totals" :key="item.categoryId" class="legend-item">
        <span class="swatch" :style="{ background: item.color }" />
        <span class="name">{{ item.name }}</span>
        <span class="share">{{ percent.format(item.share) }}</span>
        <span class="amount">{{ formatCents(item.cents) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.expense-chart {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 24px;
  margin: 8px 0 16px;
}

.chart {
  position: relative;
  width: 200px;
  height: 200px;
  margin: 0 auto;
}

.legend {
  flex: 1 1 240px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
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
}

.share {
  color: var(--text-muted);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

.amount {
  min-width: 90px;
  text-align: right;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
