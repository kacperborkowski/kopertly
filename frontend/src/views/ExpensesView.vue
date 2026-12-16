<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import type { Expense, ExpenseCreate } from '@/api'
import ExpenseChart from '@/components/ExpenseChart.vue'
import ExpenseForm from '@/components/ExpenseForm.vue'
import MonthPicker from '@/components/MonthPicker.vue'
import { useCategoriesStore } from '@/stores/categories'
import { useExpensesStore } from '@/stores/expenses'
import { defaultDateFor, formatDay, formatMonth } from '@/utils/dates'
import { totalsByCategory } from '@/utils/expenses'
import { formatCents, formatMoney, toAmountInput } from '@/utils/money'

const expenses = useExpensesStore()
const categories = useCategoriesStore()
const { month, categoryId } = storeToRefs(expenses)

const adding = ref(false)
const editingId = ref<number | null>(null)
const deletingId = ref<number | null>(null)
const deleting = ref(false)
const deleteError = ref('')

const newExpense = computed(() => ({
  amount: '',
  spent_on: defaultDateFor(month.value),
  category_id: categoryId.value,
  shop: '',
  description: '',
}))

const totals = computed(() => totalsByCategory(expenses.items, categories.items))

const categoriesById = computed(() => new Map(categories.items.map((c) => [c.id, c])))

function categoryName(expense: Expense): string | undefined {
  return categoriesById.value.get(expense.category_id)?.name
}

function meta(expense: Expense): string {
  return [formatDay(expense.spent_on), categoryName(expense) ?? '…', expense.description]
    .filter(Boolean)
    .join(' · ')
}

function draftOf(expense: Expense) {
  return {
    amount: toAmountInput(expense.amount),
    spent_on: expense.spent_on,
    category_id: expense.category_id,
    shop: expense.shop ?? '',
    description: expense.description ?? '',
  }
}

function saveEdit(id: number) {
  return (data: ExpenseCreate) => expenses.update(id, data)
}

function startAdd() {
  adding.value = true
  editingId.value = null
  deletingId.value = null
}

function startEdit(id: number) {
  editingId.value = id
  deletingId.value = null
  adding.value = false
}

function startDelete(id: number) {
  deletingId.value = id
  deleteError.value = ''
  editingId.value = null
}

async function confirmDelete(id: number) {
  deleting.value = true
  deleteError.value = ''
  try {
    await expenses.remove(id)
    deletingId.value = null
  } catch (err) {
    deleteError.value = err instanceof Error ? err.message : 'Something went wrong'
  } finally {
    deleting.value = false
  }
}

onMounted(() => categories.load())
watch([month, categoryId], () => expenses.load(), { immediate: true })
</script>

<template>
  <section>
    <h1>Expenses</h1>

    <div class="filters">
      <MonthPicker v-model="month" />
      <div class="filters-right">
        <select v-model="categoryId" class="input" aria-label="Category">
          <option :value="null">All categories</option>
          <option v-for="category in categories.items" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>
        <button v-if="!adding" class="btn btn-primary" @click="startAdd">Add expense</button>
      </div>
    </div>

    <section v-if="adding" class="card form-card">
      <h2>New expense</h2>
      <template v-if="categories.items.length === 0">
        <p class="hint">
          Add a category in <RouterLink :to="{ name: 'settings' }">Settings</RouterLink> first.
        </p>
        <button class="btn" @click="adding = false">Close</button>
      </template>
      <ExpenseForm
        v-else
        :categories="categories.items"
        :initial="newExpense"
        :save="expenses.create"
        submit-label="Add expense"
        @saved="adding = false"
        @cancel="adding = false"
      />
    </section>

    <section class="card">
      <div class="summary">
        <span class="summary-label">{{ formatMonth(month) }}</span>
        <span class="summary-total" data-testid="total">{{
          formatCents(expenses.totalCents)
        }}</span>
      </div>

      <ExpenseChart v-if="categoryId === null && totals.length > 0" :totals="totals" />

      <p v-if="expenses.loading && expenses.items.length === 0" class="hint">Loading…</p>
      <p v-else-if="expenses.error" class="field-error">
        {{ expenses.error }}
        <button class="btn" @click="expenses.load()">Try again</button>
      </p>
      <p v-else-if="expenses.items.length === 0" class="hint empty">
        No expenses in {{ formatMonth(month) }}.
      </p>
      <ul v-else class="expense-list" :class="{ stale: expenses.loading }">
        <li v-for="expense in expenses.items" :key="expense.id" class="expense-item">
          <ExpenseForm
            v-if="editingId === expense.id"
            class="edit-form"
            :categories="categories.items"
            :initial="draftOf(expense)"
            :save="saveEdit(expense.id)"
            submit-label="Save"
            @saved="editingId = null"
            @cancel="editingId = null"
          />
          <div v-else class="expense-row">
            <span
              class="swatch"
              :style="{ background: categoriesById.get(expense.category_id)?.color }"
            />
            <div class="details">
              <span class="title">{{ expense.shop || categoryName(expense) || 'Expense' }}</span>
              <span class="meta">{{ meta(expense) }}</span>
            </div>
            <span class="amount">{{ formatMoney(expense.amount) }}</span>
            <div class="row-actions">
              <button class="btn btn-ghost" @click="startEdit(expense.id)">Edit</button>
              <button class="btn btn-ghost btn-ghost-danger" @click="startDelete(expense.id)">
                Delete
              </button>
            </div>
          </div>
          <div v-if="deletingId === expense.id" class="delete-panel" role="alert">
            <p>Delete this expense of {{ formatMoney(expense.amount) }}?</p>
            <div class="row-actions">
              <button
                class="btn btn-danger"
                :disabled="deleting"
                @click="confirmDelete(expense.id)"
              >
                Delete
              </button>
              <button class="btn" @click="deletingId = null">Cancel</button>
            </div>
            <p v-if="deleteError" class="field-error">{{ deleteError }}</p>
          </div>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 16px;
}

.filters-right {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.form-card {
  margin-bottom: 16px;
}

.form-card h2 {
  margin-bottom: 12px;
}

.summary {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 8px;
}

.summary-label {
  color: var(--text-muted);
}

.summary-total {
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.empty {
  margin: 16px 0 0;
}

.expense-list {
  margin: 0;
  padding: 0;
  list-style: none;
  transition: opacity 0.15s;
}

.expense-list.stale {
  opacity: 0.5;
}

.expense-item {
  border-top: 1px solid var(--border);
}

.edit-form {
  padding: 12px 0;
}

.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.delete-panel {
  margin-bottom: 10px;
  padding: 12px;
  border: 1px solid var(--danger);
  border-radius: 8px;
}

.delete-panel p {
  margin: 0 0 8px;
}

.expense-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  padding: 10px 0;
}

.swatch {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--border);
}

.details {
  display: flex;
  flex: 1 1 160px;
  flex-direction: column;
  min-width: 0;
}

.title {
  font-weight: 500;
  overflow-wrap: anywhere;
}

.meta {
  color: var(--text-muted);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}

.amount {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
