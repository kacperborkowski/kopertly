export type Money = string
export type MoneyInput = string | number
export type IsoDate = string
export type Month = string

export interface Category {
  id: number
  name: string
  color: string
}

export interface CategoryCreate {
  name: string
  color?: string
}

export type CategoryUpdate = Partial<CategoryCreate>

export interface Expense {
  id: number
  amount: Money
  spent_on: IsoDate
  category_id: number
  shop: string | null
  description: string | null
}

export interface ExpenseCreate {
  amount: MoneyInput
  spent_on: IsoDate
  category_id: number
  shop?: string | null
  description?: string | null
}

export type ExpenseUpdate = Partial<ExpenseCreate>

export interface ExpenseFilters {
  month?: Month
  category_id?: number
}

export interface BudgetAllocation {
  category_id: number
  amount: Money
}

export interface Budget {
  month: Month
  income: Money
  allocations: BudgetAllocation[]
}

export interface BudgetUpsert {
  income: MoneyInput
  allocations: { category_id: number; amount: MoneyInput }[]
}

export interface CategorySummary {
  category_id: number
  name: string
  color: string
  planned: Money
  spent: Money
  remaining: Money
}

export interface BudgetSummary {
  month: Month
  has_budget: boolean
  income: Money
  planned_total: Money
  spent_total: Money
  remaining_total: Money
  unallocated: Money
  categories: CategorySummary[]
}

export type ImportAction = 'category' | 'income' | 'skip'

export interface ImportTarget {
  action: ImportAction
  category_id?: number | null
  name?: string | null
}

export interface ImportRowPreview {
  label: string
  cells: number
  negative_cells: number
  total: Money
  first_month: Month
  last_month: Month
  suggestion: ImportTarget
}

export interface ImportPreview {
  sheets: string[]
  first_month: Month
  last_month: Month
  rows: ImportRowPreview[]
  warnings: string[]
}

export interface ImportResult {
  categories_created: string[]
  expenses_created: number
  expenses_already_imported: number
  budgets_with_income: number
  skipped_labels: string[]
  warnings: string[]
}
