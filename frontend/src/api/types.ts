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
