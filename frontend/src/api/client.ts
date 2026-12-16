export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export interface FieldError {
  field: string
  message: string
}

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: FieldError[]

  constructor(status: number, message: string, fieldErrors: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type Query = Record<string, string | number | undefined>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  json?: unknown
  body?: FormData
}

interface ValidationIssue {
  loc: (string | number)[]
  msg: string
}

function buildUrl(path: string, query?: Query): string {
  const url = new URL(path, API_URL)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value))
  }
  return url.toString()
}

function toFieldErrors(issues: ValidationIssue[]): FieldError[] {
  return issues.map((issue) => ({
    field: issue.loc.filter((part) => part !== 'body' && part !== 'query').join('.'),
    message: issue.msg,
  }))
}

async function toApiError(response: Response): Promise<ApiError> {
  const data: unknown = await response.json().catch(() => null)
  const detail = (data as { detail?: unknown } | null)?.detail

  if (typeof detail === 'string') {
    return new ApiError(response.status, detail)
  }
  if (Array.isArray(detail)) {
    const fieldErrors = toFieldErrors(detail as ValidationIssue[])
    return new ApiError(response.status, 'Please correct the highlighted fields', fieldErrors)
  }
  return new ApiError(response.status, `Server error (${response.status})`)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, json, body } = options
  const init: RequestInit = { method }

  if (json !== undefined) {
    init.headers = { 'Content-Type': 'application/json' }
    init.body = JSON.stringify(json)
  } else if (body !== undefined) {
    init.body = body
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), init)
  } catch {
    throw new ApiError(0, 'Cannot reach the server')
  }

  if (!response.ok) throw await toApiError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
