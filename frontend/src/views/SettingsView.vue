<script setup lang="ts">
import { onMounted, ref } from 'vue'

import type { CategoryCreate } from '@/api'
import CategoryDeletePanel from '@/components/CategoryDeletePanel.vue'
import CategoryForm from '@/components/CategoryForm.vue'
import SpreadsheetImport from '@/components/SpreadsheetImport.vue'
import { useCategoriesStore } from '@/stores/categories'

const store = useCategoriesStore()
const editingId = ref<number | null>(null)
const deletingId = ref<number | null>(null)

onMounted(() => store.load())

function startEdit(id: number) {
  editingId.value = id
  deletingId.value = null
}

function startDelete(id: number) {
  deletingId.value = id
  editingId.value = null
}

function saveEdit(id: number) {
  return (data: CategoryCreate) => store.update(id, data)
}
</script>

<template>
  <section>
    <h1>Settings</h1>

    <section class="card">
      <h2>Categories</h2>
      <p class="hint">Each category is an envelope you plan money for every month.</p>

      <CategoryForm submit-label="Add category" :save="store.create" />

      <p v-if="store.loading" class="hint">Loading…</p>
      <p v-else-if="store.error" class="field-error">
        {{ store.error }}
        <button class="btn" @click="store.load()">Try again</button>
      </p>
      <p v-else-if="store.items.length === 0" class="hint">
        No categories yet. Add your first one above.
      </p>
      <ul v-else class="category-list">
        <li v-for="category in store.items" :key="category.id" class="category-row">
          <CategoryForm
            v-if="editingId === category.id"
            submit-label="Save"
            cancellable
            :initial="{ name: category.name, color: category.color }"
            :save="saveEdit(category.id)"
            @saved="editingId = null"
            @cancel="editingId = null"
          />
          <template v-else>
            <span class="swatch" :style="{ background: category.color }" />
            <span class="name">{{ category.name }}</span>
            <button class="btn btn-ghost" @click="startEdit(category.id)">Edit</button>
            <button class="btn btn-ghost btn-ghost-danger" @click="startDelete(category.id)">
              Delete
            </button>
          </template>
          <CategoryDeletePanel
            v-if="deletingId === category.id"
            :category="category"
            @done="deletingId = null"
            @cancel="deletingId = null"
          />
        </li>
      </ul>
    </section>

    <section class="card">
      <h2>Import from spreadsheet</h2>
      <p class="hint">
        Upload an .xlsx file with one sheet per year (named like 2025), months as columns and
        monthly totals in rows. Importing the same file again does not create duplicates.
      </p>
      <SpreadsheetImport />
    </section>
  </section>
</template>

<style scoped>
.card + .card {
  margin-top: 16px;
}

.category-list {
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.category-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}

.swatch {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex-shrink: 0;
}

.name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
