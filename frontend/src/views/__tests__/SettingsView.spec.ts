import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, categoriesApi } from '@/api'
import SettingsView from '@/views/SettingsView.vue'

vi.mock('@/api/categories')

const api = vi.mocked(categoriesApi)
const food = { id: 1, name: 'Food', color: '#4caf50' }
const home = { id: 2, name: 'Home', color: '#9e9e9e' }

async function render() {
  const wrapper = mount(SettingsView)
  await flushPromises()
  return wrapper
}

function rowNames(wrapper: Awaited<ReturnType<typeof render>>) {
  return wrapper.findAll('.category-row .name').map((el) => el.text())
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  api.list.mockResolvedValue([food, home])
})

describe('SettingsView', () => {
  it('lists categories', async () => {
    const wrapper = await render()

    expect(rowNames(wrapper)).toEqual(['Food', 'Home'])
  })

  it('shows empty state', async () => {
    api.list.mockResolvedValue([])

    const wrapper = await render()

    expect(wrapper.text()).toContain('No categories yet')
  })

  it('adds a category', async () => {
    api.create.mockResolvedValue({ id: 3, name: 'Cats', color: '#ff0000' })
    const wrapper = await render()

    await wrapper.get('input[name="name"]').setValue('  Cats ')
    await wrapper.get('input[name="color"]').setValue('#ff0000')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith({ name: 'Cats', color: '#ff0000' })
    expect(rowNames(wrapper)).toEqual(['Cats', 'Food', 'Home'])
    expect(wrapper.get<HTMLInputElement>('input[name="name"]').element.value).toBe('')
  })

  it('requires a name before calling the API', async () => {
    const wrapper = await render()

    await wrapper.get('form').trigger('submit')

    expect(api.create).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Name is required')
  })

  it('shows a duplicate name error under the field', async () => {
    api.create.mockRejectedValue(new ApiError(409, 'Category "food" already exists'))
    const wrapper = await render()

    await wrapper.get('input[name="name"]').setValue('food')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('.field-error').text()).toBe('Category "food" already exists')
    expect(wrapper.get('input[name="name"]').attributes('aria-invalid')).toBe('true')
  })

  it('edits a category', async () => {
    api.update.mockResolvedValue({ ...home, name: 'House' })
    const wrapper = await render()

    await wrapper.findAll('.category-row')[1]!.get('button').trigger('click')
    const editForm = wrapper.findAll('form')[1]!
    await editForm.get('input[name="name"]').setValue('House')
    await editForm.trigger('submit')
    await flushPromises()

    expect(api.update).toHaveBeenCalledWith(2, { name: 'House', color: '#9e9e9e' })
    expect(rowNames(wrapper)).toEqual(['Food', 'House'])
    expect(wrapper.findAll('form')).toHaveLength(1)
  })

  it('deletes an empty category after confirmation', async () => {
    api.remove.mockResolvedValue(undefined)
    const wrapper = await render()

    await wrapper.findAll('.category-row')[0]!.findAll('button')[1]!.trigger('click')
    await wrapper.get('.delete-panel .btn-danger').trigger('click')
    await flushPromises()

    expect(api.remove).toHaveBeenCalledWith(1, undefined)
    expect(rowNames(wrapper)).toEqual(['Home'])
  })

  it('asks where to move expenses when the category has them', async () => {
    api.remove
      .mockRejectedValueOnce(new ApiError(409, 'Category "Food" has 3 expense(s).'))
      .mockResolvedValueOnce(undefined)
    const wrapper = await render()

    await wrapper.findAll('.category-row')[0]!.findAll('button')[1]!.trigger('click')
    await wrapper.get('.delete-panel .btn-danger').trigger('click')
    await flushPromises()

    expect(wrapper.get('.delete-panel').text()).toContain('has expenses')
    expect(wrapper.get('.delete-panel .btn-danger').attributes('disabled')).toBeDefined()

    await wrapper.get('.delete-panel select').setValue(2)
    await wrapper.get('.delete-panel .btn-danger').trigger('click')
    await flushPromises()

    expect(api.remove).toHaveBeenLastCalledWith(1, 2)
    expect(rowNames(wrapper)).toEqual(['Home'])
  })
})
