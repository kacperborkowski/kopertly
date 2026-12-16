import { request } from './client'
import type { ImportPreview, ImportResult, ImportTarget } from './types'

function formWith(file: File, fields: Record<string, string> = {}): FormData {
  const form = new FormData()
  form.append('file', file)
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  return form
}

export const importsApi = {
  preview: (file: File) =>
    request<ImportPreview>('/imports/spreadsheet/preview', {
      method: 'POST',
      body: formWith(file),
    }),
  apply: (file: File, mapping: Record<string, ImportTarget>) =>
    request<ImportResult>('/imports/spreadsheet', {
      method: 'POST',
      body: formWith(file, { mapping: JSON.stringify(mapping) }),
    }),
}
