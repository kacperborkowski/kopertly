<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, onMounted, ref, watch } from 'vue'

import BudgetPlanner from '@/components/BudgetPlanner.vue'
import BudgetProgress from '@/components/BudgetProgress.vue'
import MonthPicker from '@/components/MonthPicker.vue'
import { useBudgetsStore } from '@/stores/budgets'
import { useCategoriesStore } from '@/stores/categories'
import { formatMonth, shiftMonth } from '@/utils/dates'

const budgets = useBudgetsStore()
const categories = useCategoriesStore()
const { month } = storeToRefs(budgets)

const creating = ref(false)
const confirmingDelete = ref(false)
const actionError = ref('')
const busy = ref(false)

const previousMonth = computed(() => formatMonth(shiftMonth(month.value, -1)))
const showPlanner = computed(() => budgets.budget !== null || creating.value)

async function run(action: () => Promise<unknown>) {
  actionError.value = ''
  busy.value = true
  try {
    await action()
  } catch (err) {
    actionError.value = err instanceof Error ? err.message : 'Something went wrong'
  } finally {
    busy.value = false
  }
}

async function deletePlan() {
  await run(budgets.remove)
  confirmingDelete.value = false
  creating.value = false
}

onMounted(() => categories.load())
watch(
  month,
  () => {
    creating.value = false
    confirmingDelete.value = false
    actionError.value = ''
    budgets.load()
  },
  { immediate: true },
)
</script>

<template>
  <section>
    <h1>Budget</h1>

    <div class="toolbar">
      <MonthPicker v-model="month" />
    </div>

    <section v-if="budgets.summary && budgets.summary.categories.length > 0" class="card">
      <h2 class="progress-title">Plan vs actual</h2>
      <BudgetProgress :summary="budgets.summary" />
    </section>

    <section class="card">
      <div class="card-header">
        <h2>Plan for {{ formatMonth(month) }}</h2>
        <button
          v-if="budgets.budget && !confirmingDelete"
          class="btn btn-ghost btn-ghost-danger"
          @click="confirmingDelete = true"
        >
          Delete plan
        </button>
      </div>

      <div v-if="confirmingDelete" class="delete-panel" role="alert">
        <p>Delete the plan for {{ formatMonth(month) }}? Expenses stay untouched.</p>
        <div class="actions">
          <button class="btn btn-danger" :disabled="busy" @click="deletePlan">Delete</button>
          <button class="btn" @click="confirmingDelete = false">Cancel</button>
        </div>
      </div>

      <p v-if="budgets.loading && !budgets.budget" class="hint">Loading…</p>
      <p v-else-if="budgets.error" class="field-error">
        {{ budgets.error }}
        <button class="btn" @click="budgets.load()">Try again</button>
      </p>
      <p v-else-if="categories.items.length === 0 && !categories.loading" class="hint">
        Add categories in <RouterLink :to="{ name: 'settings' }">Settings</RouterLink> to plan your
        budget.
      </p>
      <BudgetPlanner
        v-else-if="showPlanner"
        :budget="budgets.budget"
        :categories="categories.items"
        :save="budgets.save"
        @saved="creating = false"
      />
      <div v-else class="empty">
        <p class="hint">There is no plan for {{ formatMonth(month) }} yet.</p>
        <div class="actions">
          <button class="btn btn-primary" :disabled="busy" @click="run(budgets.copyPrevious)">
            Copy from {{ previousMonth }}
          </button>
          <button class="btn" @click="creating = true">Start from scratch</button>
        </div>
      </div>

      <p v-if="actionError" class="field-error">{{ actionError }}</p>
    </section>
  </section>
</template>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}

.card + .card {
  margin-top: 16px;
}

.progress-title {
  margin-bottom: 12px;
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.card-header h2 {
  margin: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.delete-panel {
  margin-bottom: 12px;
  padding: 12px;
  border: 1px solid var(--danger);
  border-radius: 8px;
}

.delete-panel p {
  margin: 0 0 8px;
}

.empty .hint {
  margin-bottom: 12px;
}
</style>
