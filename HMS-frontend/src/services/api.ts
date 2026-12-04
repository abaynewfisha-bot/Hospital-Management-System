import axios, { AxiosError, type AxiosRequestConfig } from 'axios'

export interface ApiEnvelope<T> {
  data: T
}

interface ApiErrorBody {
  error?: string
}

export class ApiError extends Error {
  public readonly status: number

  constructor(
    message: string,
    status: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const accessTokenKey = 'hms.accessToken'
export const isLocalDemoMode = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (isLocalDemoMode) {
    throw new ApiError('Backend access is disabled in local demo mode.', 0)
  }
  const token = window.localStorage.getItem(accessTokenKey)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const message = error.response?.data?.error || error.message || 'The API request failed.'
    return Promise.reject(new ApiError(message, error.response?.status || 0))
  },
)

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.get<ApiEnvelope<T>>(url, config)
  return response.data.data
}

export async function apiPost<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.post<ApiEnvelope<T>>(url, body, config)
  return response.data.data
}

export async function apiPatch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.patch<ApiEnvelope<T>>(url, body, config)
  return response.data.data
}

export async function apiDelete(url: string): Promise<void> {
  await api.delete(url)
}

export function getPageTotal(responseHeaders: unknown): number | undefined {
  if (!responseHeaders || typeof responseHeaders !== 'object') return undefined
  const headers = responseHeaders as Record<string, unknown>
  const value = headers['x-total-count']
  const total = typeof value === 'string' ? Number(value) : value
  return typeof total === 'number' && Number.isFinite(total) ? total : undefined
}