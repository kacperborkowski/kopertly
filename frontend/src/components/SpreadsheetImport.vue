<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import { importsApi, type ImportPreview, type ImportResult } from '@/api'
import { useCategoriesStore } from '@/stores/categories'
import { formatMonth } from '@/utils/dates'
import {
  categoryChoice,
  choiceFromSuggestion,
  INCOME,
  MAX_NAME_LENGTH,
  nameError,
  NEW_CATEGORY,
  newCategoryNames,
  SKIP,
  toTarget,
  type ImportChoice,
} from '@/utils/imports'
import { formatMoney } from '@/utils/money'

const categories = useCategoriesStore()
const id = useId()

const file = ref<File | null>(null)
const preview = ref<ImportPreview | null>(null)
const choices = ref<Record<string, ImportChoice>>({})
const result = ref<ImportResult | null>(null)
const busy = ref(false)
const error = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const choiceList = computed(() => Object.values(choices.value))
const counts = computed(() => ({
  categories: choiceList.value.filter((c) => c.choice !== SKIP && c.choice !== INCOME).length,
  income: choiceList.value.filter((c) => c.choice === INCOME).length,
  skip: choiceList.value.filter((c) => c.choice === SKIP).length,
}))
const newNames = computed(() =>
  newCategoryNames(
    choiceList.value,
    categories.items.map((category) => category.name),
  ),
)
const hasNameErrors = computed(() => choiceList.value.some((choice) => nameError(choice)))

function message(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}

async function onFileChange(event: Event) {
  const selected = (event.target as HTMLInputElement).files?.[0] ?? null
  file.value = selected
  preview.value = null
  result.value = null
  error.value = ''
  if (!selected) return
  busy.value = true
  try {
    const loaded = await importsApi.preview(selected)
    choices.value = Object.fromEntries(
      loaded.rows.map((row) => [row.label, choiceFromSuggestion(row)]),
    )
    preview.value = loaded
  } catch (err) {
    error.value = message(err)
  } finally {
    busy.value = false
  }
}

async function runImport() {
  if (!file.value || hasNameErrors.value) return
  error.value = ''
  busy.value = true
  try {
    const mapping = Object.fromEntries(
      Object.entries(choices.value).map(([label, choice]) => [label, toTarget(choice)]),
    )
    result.value = await importsApi.apply(file.value, mapping)
    preview.value = null
    await categories.load()
  } catch (err) {
    error.value = message(err)
  } finally {
    busy.value = false
  }
}

function startOver() {
  file.value = null
  preview.value = null
  result.value = null
  error.value = ''
  if (fileInput.value) fileInput.value.value = ''
}
</script>

<template>
  <div class="spreadsheet-import">
    <div v-if="!result" class="file-row">
      <label class="btn" :for="`${id}-file`">Choose .xlsx file</label>
      <input
        :id="`${id}-file`"
        ref="fileInput"
        class="visually-hidden"
        type="file"
        name="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        :disabled="busy"
        @change="onFileChange"
      />
      <span class="file-name">{{ file?.name ?? 'No file chosen' }}</span>
    </div>

    <p v-if="busy && !preview" class="hint">Reading the file…</p>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>

    <template v-if="preview">
      <p class="hint">
        Found {{ preview.rows.length }} rows in sheets {{ preview.sheets.join(', ') }}, from
        {{ formatMonth(preview.first_month) }} to {{ formatMonth(preview.last_month) }}. Choose
        where each row goes. Rows with the same new category name are merged.
      </p>

      <details v-if="preview.warnings.length > 0" class="warnings">
        <summary>{{ preview.warnings.length }} warning(s) in the file</summary>
        <ul>
          <li v-for="warning in preview.warnings" :key="warning">{{ warning }}</li>
        </ul>
      </details>

      <ul class="rows">
        <li v-for="row in preview.rows" :key="row.label" class="row">
          <div class="row-info">
            <span class="label">{{ row.label }}</span>
            <span class="meta">
              {{ row.cells }} month(s) · {{ formatMonth(row.first_month) }} –
              {{ formatMonth(row.last_month) }} · {{ formatMoney(row.total) }}
              <template v-if="row.negative_cells > 0">
                · {{ row.negative_cells }} negative value(s) will be skipped
              </template>
            </span>
          </div>
          <div class="row-target">
            <select
              v-model="choices[row.label]!.choice"
              class="input"
              :aria-label="`Target for ${row.label}`"
            >
              <option :value="NEW_CATEGORY">New category…</option>
              <optgroup v-if="categories.items.length > 0" label="Existing categories">
                <option
                  v-for="category in categories.items"
                  :key="category.id"
                  :value="categoryChoice(category.id)"
                >
                  {{ category.name }}
                </option>
              </optgroup>
              <option :value="INCOME">Income</option>
              <option :value="SKIP">Skip</option>
            </select>
            <template v-if="choices[row.label]!.choice === NEW_CATEGORY">
              <input
                v-model="choices[row.label]!.name"
                class="input"
                :aria-label="`New category name for ${row.label}`"
                :maxlength="MAX_NAME_LENGTH"
                :aria-invalid="Boolean(nameError(choices[row.label]!))"
              />
              <p v-if="nameError(choices[row.label]!)" class="field-error">
                {{ nameError(choices[row.label]!) }}
              </p>
            </template>
          </div>
        </li>
      </ul>

      <div class="summary" data-testid="import-summary">
        <p>
          {{ counts.categories }} row(s) to categories, {{ counts.income }} to income,
          {{ counts.skip }} skipped.
        </p>
        <p v-if="newNames.length > 0">New categories: {{ newNames.join(', ') }}</p>
      </div>

      <div class="actions">
        <button class="btn btn-primary" :disabled="busy || hasNameErrors" @click="runImport">
          {{ busy ? 'Importing…' : 'Import' }}
        </button>
        <button class="btn" :disabled="busy" @click="startOver">Cancel</button>
      </div>
    </template>

    <div v-if="result" class="result" role="status">
      <h3>Import finished</h3>
      <ul>
        <li>{{ result.expenses_created }} expense(s) added</li>
        <li v-if="result.expenses_already_imported > 0">
          {{ result.expenses_already_imported }} already imported before, skipped
        </li>
        <li>{{ result.budgets_with_income }} month(s) with income</li>
        <li v-if="result.categories_created.length > 0">
          New categories: {{ result.categories_created.join(', ') }}
        </li>
      </ul>
      <details v-if="result.warnings.length > 0" class="warnings">
        <summary>{{ result.warnings.length }} warning(s)</summary>
        <ul>
          <li v-for="warning in result.warnings" :key="warning">{{ warning }}</li>
        </ul>
      </details>
      <button class="btn" @click="startOver">Import another file</button>
    </div>
  </div>
</template>

<style scoped>
.file-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.file-row label {
  display: inline-flex;
  align-items: center;
}

.file-name {
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.warnings {
  margin-bottom: 12px;
  color: var(--text-muted);
  font-size: 0.875rem;
}

.warnings summary {
  cursor: pointer;
}

.rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

.row-info {
  display: flex;
  flex: 1 1 260px;
  flex-direction: column;
  min-width: 0;
}

.label {
  font-weight: 500;
  overflow-wrap: anywhere;
}

.meta {
  color: var(--text-muted);
  font-size: 0.8125rem;
}

.row-target {
  display: flex;
  flex: 1 1 220px;
  flex-direction: column;
  gap: 6px;
  max-width: 320px;
}

.summary {
  margin: 12px 0;
  padding-top: 12px;
  border-top: 2px solid var(--border);
}

.summary p {
  margin: 0 0 4px;
}

.actions {
  display: flex;
  gap: 8px;
}

.result h3 {
  margin: 0 0 8px;
}

.result ul {
  margin: 0 0 12px;
  padding-left: 20px;
}
</style>
