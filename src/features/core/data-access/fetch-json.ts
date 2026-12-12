import { API_URL } from '@/features/core/data-access/api-url'

export class RequestError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}) },
  })
  const text = await response.text()

  if (!response.ok) {
    let error: string | undefined
    try {
      error = JSON.parse(text).error
    } catch {}
    throw error ? new RequestError(error, response.status) : new Error(`Request failed (${response.status})`)
  }

  return JSON.parse(text) as T
}
