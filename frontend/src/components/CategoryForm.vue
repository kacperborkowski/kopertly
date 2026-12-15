<script setup lang="ts">
import { ref, useId } from 'vue'

import { ApiError, type CategoryCreate } from '@/api'

const DEFAULT_COLOR = '#9e9e9e'

const props = withDefaults(
  defineProps<{
    save: (data: CategoryCreate) => Promise<unknown>
    submitLabel: string
    initial?: CategoryCreate
    cancellable?: boolean
  }>(),
  { initial: () => ({ name: '', color: DEFAULT_COLOR }), cancellable: false },
)

const emit = defineEmits<{ saved: []; cancel: [] }>()

const nameId = useId()
const name = ref(props.initial.name)
const color = ref(props.initial.color ?? DEFAULT_COLOR)
const saving = ref(false)
const fieldErrors = ref<Record<string, string>>({})
const formError = ref('')

function showError(err: unknown) {
  if (!(err instanceof ApiError)) {
    formError.value = 'Something went wrong'
  } else if (err.status === 409) {
    fieldErrors.value = { name: err.message }
  } else if (err.fieldErrors.length > 0) {
    fieldErrors.value = Object.fromEntries(err.fieldErrors.map((f) => [f.field, f.message]))
  } else {
    formError.value = err.message
  }
}

async function submit() {
  fieldErrors.value = {}
  formError.value = ''
  if (!name.value.trim()) {
    fieldErrors.value = { name: 'Name is required' }
    return
  }
  saving.value = true
  try {
    await props.save({ name: name.value.trim(), color: color.value })
    if (!props.cancellable) {
      name.value = ''
      color.value = DEFAULT_COLOR
    }
    emit('saved')
  } catch (err) {
    showError(err)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="category-form" novalidate @submit.prevent="submit">
    <label class="color-field">
      <span class="visually-hidden">Color</span>
      <input v-model="color" type="color" name="color" />
    </label>
    <div class="name-field">
      <label class="visually-hidden" :for="nameId">Name</label>
      <input
        :id="nameId"
        v-model="name"
        class="input"
        name="name"
        placeholder="Category name"
        maxlength="50"
        autocomplete="off"
        :aria-invalid="Boolean(fieldErrors.name)"
      />
      <p v-if="fieldErrors.name" class="field-error">{{ fieldErrors.name }}</p>
      <p v-if="fieldErrors.color" class="field-error">{{ fieldErrors.color }}</p>
      <p v-if="formError" class="field-error">{{ formError }}</p>
    </div>
    <button class="btn btn-primary" type="submit" :disabled="saving">{{ submitLabel }}</button>
    <button v-if="cancellable" class="btn" type="button" @click="emit('cancel')">Cancel</button>
  </form>
</template>

<style scoped>
.category-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
}

.name-field {
  flex: 1 1 180px;
}

.name-field .input {
  width: 100%;
}

.color-field input {
  width: 40px;
  height: 38px;
  padding: 2px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  cursor: pointer;
}
</style>
