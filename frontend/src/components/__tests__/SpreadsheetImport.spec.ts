import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, categoriesApi, importsApi, type ImportPreview } from '@/api'
import SpreadsheetImport from '@/components/SpreadsheetImport.vue'
import { useCategoriesStore } from '@/stores/categories'

vi.mock('@/api/categories')
vi.mock('@/api/imports')

const categories = vi.mocked(categoriesApi)
const imports = vi.mocked(importsApi)

const preview: ImportPreview = {
  sheets: ['2024', '2025'],
  first_month: '2024-01',
  last_month: '2025-12',
  warnings: ['Sheet 2024, row 9: numbers without a label, skipped'],
  rows: [
    {
      label: 'Paliwo',
      cells: 24,
      negative_cells: 0,
      total: '7200.00',
      first_month: '2024-01',
      last_month: '2025-12',
      suggestion: { action: 'category', category_id: 2 },
    },
    {
      label: 'Kot :)',
      cells: 12,
      negative_cells: 1,
      total: '900.00',
      first_month: '2024-01',
      last_month: '2024-12',
      suggestion: { action: 'category', name: 'Kot :)' },
    },
    {
      label: 'Przychody',
      cells: 24,
      negative_cells: 0,
      total: '120000.00',
      first_month: '2024-01',
      last_month: '2025-12',
      suggestion: { action: 'income' },
    },
    {
      label: 'Suma',
      cells: 24,
      negative_cells: 0,
      total: '50000.00',
      first_month: '2024-01',
      last_month: '2025-12',
      suggestion: { action: 'skip' },
    },
  ],
}

const file = new File(['xlsx'], 'Wydatki.xlsx')

async function render() {
  await useCategoriesStore().load()
  const wrapper = mount(SpreadsheetImport)
  const input = wrapper.get<HTMLInputElement>('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [file] })
  await input.trigger('change')
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  categories.list.mockResolvedValue([
    { id: 1, name: 'Food', color: '#4caf50' },
    { id: 2, name: 'Paliwo', color: '#2196f3' },
  ])
  imports.preview.mockResolvedValue(preview)
})

describe('SpreadsheetImport', () => {
  it('previews the file with suggested targets', async () => {
    const wrapper = await render()

    expect(imports.preview).toHaveBeenCalledWith(file)
    expect(wrapper.text()).toContain('Wydatki.xlsx')
    expect(wrapper.text()).toContain('Found 4 rows in sheets 2024, 2025')
    expect(wrapper.text()).toContain('1 warning(s) in the file')
    expect(wrapper.text()).toContain('1 negative value(s) will be skipped')

    const selects = wrapper.findAll<HTMLSelectElement>('select')
    expect(selects.map((s) => s.element.value)).toEqual(['category:2', 'new', 'income', 'skip'])
    expect(wrapper.get('[data-testid="import-summary"]').text()).toContain(
      '2 row(s) to categories, 1 to income, 1 skipped.',
    )
    expect(wrapper.get('[data-testid="import-summary"]').text()).toContain('New categories: Kot :)')
  })

  it('imports with the chosen mapping and refreshes categories', async () => {
    imports.apply.mockResolvedValue({
      categories_created: ['Koty'],
      expenses_created: 36,
      expenses_already_imported: 0,
      budgets_with_income: 24,
      skipped_labels: ['Suma'],
      warnings: [],
    })
    const wrapper = await render()

    await wrapper.get('input[aria-label="New category name for Kot :)"]').setValue('Koty')
    await wrapper.get('.actions .btn-primary').trigger('click')
    await flushPromises()

    expect(imports.apply).toHaveBeenCalledWith(file, {
      Paliwo: { action: 'category', category_id: 2 },
      'Kot :)': { action: 'category', name: 'Koty' },
      Przychody: { action: 'income' },
      Suma: { action: 'skip' },
    })
    expect(wrapper.text()).toContain('Import finished')
    expect(wrapper.text()).toContain('36 expense(s) added')
    expect(wrapper.text()).toContain('New categories: Koty')
    expect(categories.list).toHaveBeenCalledTimes(2)
  })

  it('blocks import when a new category name is empty', async () => {
    const wrapper = await render()

    await wrapper.get('input[aria-label="New category name for Kot :)"]').setValue(' ')

    expect(wrapper.text()).toContain('Enter a category name')
    expect(wrapper.get('.actions .btn-primary').attributes('disabled')).toBeDefined()
  })

  it('maps a row to an existing category', async () => {
    imports.apply.mockResolvedValue({
      categories_created: [],
      expenses_created: 1,
      expenses_already_imported: 0,
      budgets_with_income: 0,
      skipped_labels: [],
      warnings: [],
    })
    const wrapper = await render()

    await wrapper.get('select[aria-label="Target for Kot :)"]').setValue('category:1')
    expect(wrapper.find('input[aria-label="New category name for Kot :)"]').exists()).toBe(false)

    await wrapper.get('.actions .btn-primary').trigger('click')
    await flushPromises()

    expect(imports.apply.mock.calls[0]![1]['Kot :)']).toEqual({
      action: 'category',
      category_id: 1,
    })
  })

  it('shows a readable error for a wrong file', async () => {
    imports.preview.mockRejectedValue(new ApiError(422, 'Could not read the .xlsx file'))

    const wrapper = await render()

    expect(wrapper.get('[role="alert"]').text()).toBe('Could not read the .xlsx file')
    expect(wrapper.find('select').exists()).toBe(false)
  })
})
