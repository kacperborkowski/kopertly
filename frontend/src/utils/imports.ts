import type { ImportRowPreview, ImportTarget } from '@/api'

export interface ImportChoice {
  choice: string
  name: string
}

export const NEW_CATEGORY = 'new'
export const INCOME = 'income'
export const SKIP = 'skip'
export const MAX_NAME_LENGTH = 50

export function categoryChoice(id: number): string {
  return `category:${id}`
}

export function choiceFromSuggestion(row: ImportRowPreview): ImportChoice {
  const { suggestion } = row
  const fallbackName = row.label.slice(0, MAX_NAME_LENGTH)
  if (suggestion.action === 'skip') return { choice: SKIP, name: fallbackName }
  if (suggestion.action === 'income') return { choice: INCOME, name: fallbackName }
  if (suggestion.category_id != null) {
    return { choice: categoryChoice(suggestion.category_id), name: fallbackName }
  }
  return { choice: NEW_CATEGORY, name: suggestion.name ?? fallbackName }
}

export function nameError(choice: ImportChoice): string | null {
  if (choice.choice !== NEW_CATEGORY) return null
  const name = choice.name.trim()
  if (!name) return 'Enter a category name'
  if (name.length > MAX_NAME_LENGTH) return `At most ${MAX_NAME_LENGTH} characters`
  return null
}

export function toTarget(choice: ImportChoice): ImportTarget {
  if (choice.choice === SKIP) return { action: 'skip' }
  if (choice.choice === INCOME) return { action: 'income' }
  if (choice.choice === NEW_CATEGORY) return { action: 'category', name: choice.name.trim() }
  return { action: 'category', category_id: Number(choice.choice.split(':')[1]) }
}

export function newCategoryNames(choices: ImportChoice[], existing: string[] = []): string[] {
  const taken = new Set(existing.map((name) => name.toLowerCase()))
  const names = new Map<string, string>()
  for (const choice of choices) {
    if (choice.choice !== NEW_CATEGORY) continue
    const name = choice.name.trim()
    const key = name.toLowerCase()
    if (name && !taken.has(key) && !names.has(key)) names.set(key, name)
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b))
}
