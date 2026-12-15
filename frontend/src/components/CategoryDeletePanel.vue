<script setup lang="ts">
import { computed, ref } from 'vue'

import { ApiError, type Category } from '@/api'
import { useCategoriesStore } from '@/stores/categories'

const props = defineProps<{ category: Category }>()
const emit = defineEmits<{ done: []; cancel: [] }>()

const store = useCategoriesStore()
const needsMove = ref(false)
const moveTo = ref<number | null>(null)
const busy = ref(false)
const error = ref('')

const targets = computed(() => store.items.filter((item) => item.id !== props.category.id))

async function confirm() {
  error.value = ''
  busy.value = true
  try {
    await store.remove(props.category.id, moveTo.value ?? undefined)
    emit('done')
  } catch (err) {
    if (err instanceof ApiError && err.status === 409 && !needsMove.value) {
      needsMove.value = true
    } else {
      error.value = err instanceof Error ? err.message : 'Something went wrong'
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="delete-panel" role="alert">
    <template v-if="!needsMove">
      <p>Delete “{{ category.name }}”?</p>
      <div class="actions">
        <button class="btn btn-danger" :disabled="busy" @click="confirm">Delete</button>
        <button class="btn" @click="emit('cancel')">Cancel</button>
      </div>
    </template>
    <template v-else-if="targets.length === 0">
      <p>“{{ category.name }}” has expenses. Add another category first to move them there.</p>
      <div class="actions">
        <button class="btn" @click="emit('cancel')">Cancel</button>
      </div>
    </template>
    <template v-else>
      <p>
        “{{ category.name }}” has expenses. Choose a category to move them to. Its budget plans will
        be moved too.
      </p>
      <div class="actions">
        <select v-model="moveTo" class="input" aria-label="Move expenses to">
          <option :value="null" disabled>Choose a category</option>
          <option v-for="target in targets" :key="target.id" :value="target.id">
            {{ target.name }}
          </option>
        </select>
        <button class="btn btn-danger" :disabled="busy || moveTo === null" @click="confirm">
          Move and delete
        </button>
        <button class="btn" @click="emit('cancel')">Cancel</button>
      </div>
    </template>
    <p v-if="error" class="field-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.delete-panel {
  width: 100%;
  margin-top: 8px;
  padding: 12px;
  border: 1px solid var(--danger);
  border-radius: 8px;
}

.delete-panel p {
  margin: 0 0 8px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
