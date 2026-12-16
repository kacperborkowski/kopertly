import { describe, expect, it } from 'vitest'

import type { ImportRowPreview } from '@/api'
import {
  choiceFromSuggestion,
  nameError,
  newCategoryNames,
  toTarget,
  type ImportChoice,
} from '@/utils/imports'

function row(label: string, suggestion: ImportRowPreview['suggestion']): ImportRowPreview {
  return {
    label,
    cells: 1,
    negative_cells: 0,
    total: '10.00',
    first_month: '2025-01',
    last_month: '2025-01',
    suggestion,
  }
}

describe('import choices', () => {
  it('turns suggestions into choices', () => {
    expect(choiceFromSuggestion(row('Suma', { action: 'skip' })).choice).toBe('skip')
    expect(choiceFromSuggestion(row('Przychody', { action: 'income' })).choice).toBe('income')
    expect(choiceFromSuggestion(row('Paliwo', { action: 'category', category_id: 3 })).choice).toBe(
      'category:3',
    )
    expect(choiceFromSuggestion(row('Kot :)', { action: 'category', name: 'Kot :)' }))).toEqual({
      choice: 'new',
      name: 'Kot :)',
    })
  })

  it('turns choices into API targets', () => {
    expect(toTarget({ choice: 'skip', name: '' })).toEqual({ action: 'skip' })
    expect(toTarget({ choice: 'income', name: '' })).toEqual({ action: 'income' })
    expect(toTarget({ choice: 'category:3', name: '' })).toEqual({
      action: 'category',
      category_id: 3,
    })
    expect(toTarget({ choice: 'new', name: '  Koty ' })).toEqual({
      action: 'category',
      name: 'Koty',
    })
  })

  it('validates new category names', () => {
    expect(nameError({ choice: 'new', name: '  ' })).toBe('Enter a category name')
    expect(nameError({ choice: 'new', name: 'x'.repeat(51) })).toBe('At most 50 characters')
    expect(nameError({ choice: 'new', name: 'Koty' })).toBeNull()
    expect(nameError({ choice: 'skip', name: '' })).toBeNull()
  })

  it('lists distinct new names that do not exist yet', () => {
    const choices: ImportChoice[] = [
      { choice: 'new', name: 'Koty' },
      { choice: 'new', name: 'koty ' },
      { choice: 'new', name: 'Food' },
      { choice: 'new', name: 'Dom' },
      { choice: 'skip', name: 'Suma' },
    ]

    expect(newCategoryNames(choices, ['food'])).toEqual(['Dom', 'Koty'])
  })
})
