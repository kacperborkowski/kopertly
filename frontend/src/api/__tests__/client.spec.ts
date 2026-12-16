import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, API_URL, categoriesApi, expensesApi, importsApi } from '@/api'

function mockFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function catchError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
  }
  throw new Error('Expected ApiError')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('request', () => {
  it('returns parsed JSON', async () => {
    mockFetch(200, [{ id: 1, name: 'Food', color: '#4CAF50' }])

    await expect(categoriesApi.list()).resolves.toEqual([{ id: 1, name: 'Food', color: '#4CAF50' }])
  })

  it('sends JSON body with method and header', async () => {
    const fetchMock = mockFetch(201, { id: 2, name: 'Home', color: '#9E9E9E' })

    await categoriesApi.create({ name: 'Home' })

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${API_URL}/categories`)
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(String(init?.body))).toEqual({ name: 'Home' })
  })

  it('adds only defined query params', async () => {
    const fetchMock = mockFetch(200, [])

    await expensesApi.list({ month: '2026-12', category_id: undefined })

    expect(fetchMock.mock.calls[0]![0]).toBe(`${API_URL}/expenses?month=2026-12`)
  })

  it('returns undefined for 204', async () => {
    mockFetch(204)

    await expect(categoriesApi.remove(1)).resolves.toBeUndefined()
  })

  it('turns string detail into ApiError', async () => {
    mockFetch(409, { detail: 'Category "Food" already exists' })

    const error = await catchError(categoriesApi.create({ name: 'food' }))

    expect(error.status).toBe(409)
    expect(error.message).toBe('Category "Food" already exists')
    expect(error.fieldErrors).toEqual([])
  })

  it('turns validation errors into field errors', async () => {
    mockFetch(422, {
      detail: [{ loc: ['body', 'color'], msg: 'String should match pattern', type: 'x' }],
    })

    const error = await catchError(categoriesApi.create({ name: 'Home', color: 'zielony' }))

    expect(error.status).toBe(422)
    expect(error.fieldErrors).toEqual([{ field: 'color', message: 'String should match pattern' }])
  })

  it('reports network failure as status 0', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')),
    )

    const error = await catchError(categoriesApi.list())

    expect(error.status).toBe(0)
    expect(error.message).toBe('Cannot reach the server')
  })

  it('sends a spreadsheet with mapping as form data', async () => {
    const fetchMock = mockFetch(200, {})
    const file = new File(['xlsx'], 'Wydatki.xlsx')

    await importsApi.apply(file, { Suma: { action: 'skip' } })

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe(`${API_URL}/imports/spreadsheet`)
    expect(init?.headers).toBeUndefined()
    const form = init?.body as FormData
    expect((form.get('file') as File).name).toBe('Wydatki.xlsx')
    expect(JSON.parse(String(form.get('mapping')))).toEqual({ Suma: { action: 'skip' } })
  })
})
