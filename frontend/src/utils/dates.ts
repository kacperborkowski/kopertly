import type { IsoDate, Month } from '@/api'

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const dayFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function parseMonth(month: Month): Date {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(Date.UTC(year ?? 1970, (monthNumber ?? 1) - 1, 1))
}

export function currentMonth(today: Date = new Date()): Month {
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}`
}

export function shiftMonth(month: Month, delta: number): Month {
  const date = parseMonth(month)
  date.setUTCMonth(date.getUTCMonth() + delta)
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`
}

export function formatMonth(month: Month): string {
  return monthFormatter.format(parseMonth(month))
}

export function formatDay(date: IsoDate): string {
  return dayFormatter.format(new Date(`${date}T00:00:00Z`))
}

export function todayIso(today: Date = new Date()): IsoDate {
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
}

export function defaultDateFor(month: Month, today: Date = new Date()): IsoDate {
  return currentMonth(today) === month ? todayIso(today) : `${month}-01`
}
