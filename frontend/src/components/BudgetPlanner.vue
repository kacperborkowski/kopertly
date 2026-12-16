<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'

import type { Budget, BudgetUpsert, Category } from '@/api'
import { formatCents, parsePlanAmount, toAmountInput, toCents } from '@/utils/money'

const props = defineProps<{
  budget: Budget | null
  categories: Category[]
  save: (data: BudgetUpsert) => Promise<unknown>
}>()

const emit = defineEmits<{ saved: [] }>()

const id = useId()
const income = ref('')
const amounts = ref<Record<number, string>>({})
const saving = ref(false)
const error = ref('')
const savedMessage = ref(false)

function toInput(amount: string | undefined): string {
  return amount === undefined || toCents(amount) === 0 ? '' : toAmountInput(amount)
}

function reset() {
  income.value = toInput(props.budget?.income)
  amounts.value = Object.fromEntries(
    props.categories.map((category) => [
      category.id,
      toInput(props.budget?.allocations.find((a) => a.category_id === category.id)?.amount),
    ]),
  )
  error.value = ''
}

watch(() => [props.budget, props.categories], reset, { immediate: true })

const invalidIds = computed(
  () =>
    new Set(
      props.categories
        .filter((category) => parsePlanAmount(amounts.value[category.id] ?? '') === null)
        .map((category) => category.id),
    ),
)

const incomeInvalid = computed(() => parsePlanAmount(income.value) === null)

function centsOf(input: string): number {
  const amount = parsePlanAmount(input)
  return amount === null ? 0 : toCents(amount)
}

const incomeCents = computed(() => centsOf(income.value))
const plannedCents = computed(() =>
  props.categories.reduce((sum, category) => sum + centsOf(amounts.value[category.id] ?? ''), 0),
)
const leftCents = computed(() => incomeCents.value - plannedCents.value)

async function submit() {
  error.value = ''
  savedMessage.value = false
  if (incomeInvalid.value || invalidIds.value.size > 0) {
    error.value = 'Fix the highlighted amounts, e.g. 1200 or 350,50'
    return
  }
  const allocations = props.categories
    .map((category) => ({
      category_id: category.id,
      amount: parsePlanAmount(amounts.value[category.id] ?? '') ?? '0',
    }))
    .filter((allocation) => Number(allocation.amount) > 0)

  saving.value = true
  try {
    await props.save({ income: parsePlanAmount(income.value) ?? '0', allocations })
    savedMessage.value = true
    emit('saved')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Something went wrong'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="planner" novalidate @submit.prevent="submit">
    <div class="income-row">
      <label :for="`${id}-income`">Income</label>
      <input
        :id="`${id}-income`"
        v-model="income"
        class="input amount-input"
        name="income"
        inputmode="decimal"
        placeholder="0,00"
        autocomplete="off"
        :aria-invalid="incomeInvalid"
      />
    </div>

    <ul class="allocations">
      <li v-for="category in categories" :key="category.id" class="allocation-row">
        <span class="swatch" :style="{ background: category.color }" />
        <label class="name" :for="`${id}-${category.id}`">{{ category.name }}</label>
        <input
          :id="`${id}-${category.id}`"
          v-model="amounts[category.id]"
          class="input amount-input"
          :name="`category-${category.id}`"
          inputmode="decimal"
          placeholder="0,00"
          autocomplete="off"
          :aria-invalid="invalidIds.has(category.id)"
        />
      </li>
    </ul>

    <dl class="totals">
      <div>
        <dt>Planned</dt>
        <dd data-testid="planned">{{ formatCents(plannedCents) }}</dd>
      </div>
      <div :class="{ over: leftCents < 0 }">
        <dt>{{ leftCents < 0 ? 'Over income by' : 'Left to plan' }}</dt>
        <dd data-testid="left">{{ formatCents(Math.abs(leftCents)) }}</dd>
      </div>
    </dl>

    <p v-if="error" class="field-error">{{ error }}</p>
    <p v-else-if="savedMessage" class="saved" role="status">Plan saved</p>

    <div class="actions">
      <button class="btn btn-primary" type="submit" :disabled="saving">Save plan</button>
      <button class="btn" type="button" :disabled="saving" @click="reset">Reset</button>
    </div>
  </form>
</template>

<style scoped>
.income-row,
.allocation-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.income-row {
  padding-bottom: 12px;
  font-weight: 600;
}

.income-row label {
  flex: 1;
}

.allocations {
  margin: 0;
  padding: 0;
  list-style: none;
}

.allocation-row {
  border-top: 1px solid var(--border);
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

.amount-input {
  width: 130px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.totals {
  display: grid;
  gap: 4px;
  margin: 12px 0;
  padding-top: 12px;
  border-top: 2px solid var(--border);
}

.totals div {
  display: flex;
  justify-content: space-between;
}

.totals dt {
  color: var(--text-muted);
}

.totals dd {
  margin: 0;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.totals .over dt,
.totals .over dd {
  color: var(--danger);
}

.saved {
  margin: 0 0 8px;
  color: var(--accent);
}

.actions {
  display: flex;
  gap: 8px;
}
</style>
