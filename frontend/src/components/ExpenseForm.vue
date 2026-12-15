<script setup lang="ts">
import { ref, useId } from 'vue'

import { ApiError, type Category, type ExpenseCreate, type IsoDate } from '@/api'
import { parseAmount } from '@/utils/money'

interface ExpenseDraft {
  amount: string
  spent_on: IsoDate
  category_id: number | null
  shop: string
  description: string
}

const props = defineProps<{
  categories: Category[]
  initial: ExpenseDraft
  save: (data: ExpenseCreate) => Promise<unknown>
  submitLabel: string
}>()

const emit = defineEmits<{ saved: []; cancel: [] }>()

const id = useId()
const draft = ref<ExpenseDraft>({ ...props.initial })
const saving = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')

function validate(): ExpenseCreate | null {
  const found: Record<string, string> = {}
  const amount = parseAmount(draft.value.amount)
  if (amount === null) found.amount = 'Enter an amount greater than 0, e.g. 12,50'
  if (!draft.value.spent_on) found.spent_on = 'Pick a date'
  if (draft.value.category_id === null) found.category_id = 'Pick a category'
  errors.value = found
  if (amount === null || draft.value.category_id === null || !draft.value.spent_on) return null
  return {
    amount,
    spent_on: draft.value.spent_on,
    category_id: draft.value.category_id,
    shop: draft.value.shop.trim() || null,
    description: draft.value.description.trim() || null,
  }
}

function showError(err: unknown) {
  if (err instanceof ApiError && err.fieldErrors.length > 0) {
    errors.value = Object.fromEntries(err.fieldErrors.map((f) => [f.field, f.message]))
  } else {
    formError.value = err instanceof Error ? err.message : 'Something went wrong'
  }
}

async function submit() {
  formError.value = ''
  const data = validate()
  if (data === null) return
  saving.value = true
  try {
    await props.save(data)
    emit('saved')
  } catch (err) {
    showError(err)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="expense-form" novalidate @submit.prevent="submit">
    <div class="field">
      <label :for="`${id}-amount`">Amount (zł)</label>
      <input
        :id="`${id}-amount`"
        v-model="draft.amount"
        class="input"
        name="amount"
        inputmode="decimal"
        placeholder="0,00"
        autocomplete="off"
        :aria-invalid="Boolean(errors.amount)"
      />
      <p v-if="errors.amount" class="field-error">{{ errors.amount }}</p>
    </div>

    <div class="field">
      <label :for="`${id}-date`">Date</label>
      <input
        :id="`${id}-date`"
        v-model="draft.spent_on"
        class="input"
        name="spent_on"
        type="date"
        :aria-invalid="Boolean(errors.spent_on)"
      />
      <p v-if="errors.spent_on" class="field-error">{{ errors.spent_on }}</p>
    </div>

    <div class="field">
      <label :for="`${id}-category`">Category</label>
      <select
        :id="`${id}-category`"
        v-model="draft.category_id"
        class="input"
        name="category_id"
        :aria-invalid="Boolean(errors.category_id)"
      >
        <option :value="null" disabled>Choose a category</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>
      <p v-if="errors.category_id" class="field-error">{{ errors.category_id }}</p>
    </div>

    <div class="field">
      <label :for="`${id}-shop`">Shop <span class="optional">(optional)</span></label>
      <input
        :id="`${id}-shop`"
        v-model="draft.shop"
        class="input"
        name="shop"
        maxlength="100"
        autocomplete="off"
        :aria-invalid="Boolean(errors.shop)"
      />
      <p v-if="errors.shop" class="field-error">{{ errors.shop }}</p>
    </div>

    <div class="field field-wide">
      <label :for="`${id}-description`">
        Description <span class="optional">(optional)</span>
      </label>
      <input
        :id="`${id}-description`"
        v-model="draft.description"
        class="input"
        name="description"
        maxlength="255"
        autocomplete="off"
        :aria-invalid="Boolean(errors.description)"
      />
      <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
    </div>

    <p v-if="formError" class="field-error field-wide">{{ formError }}</p>

    <div class="actions field-wide">
      <button class="btn btn-primary" type="submit" :disabled="saving">{{ submitLabel }}</button>
      <button class="btn" type="button" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>

<style scoped>
.expense-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
}

.field-wide {
  grid-column: 1 / -1;
}

.optional {
  color: var(--text-muted);
  font-weight: 400;
}

.actions {
  display: flex;
  gap: 8px;
}
</style>
