import { api, apiGet, apiPost, type ApiEnvelope } from './api'

export interface AdminUser {
  id: number
  email: string
  role: string
  firstName: string
  lastName: string
  phone: string | null
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
}

export interface Department {
  id: number
  code: string
  name: string
  description: string | null
  isActive: boolean
}

export interface SystemSetting {
  settingKey: string
  settingValue: unknown
}

export const adminService = {
  users: (params: { search?: string; limit?: number } = {}) =>
    apiGet<AdminUser[]>('/users', { params }),
  updateUser: (id: number, input: { isActive: boolean }) =>
    api.patch<ApiEnvelope<AdminUser>>(`/users/${id}`, input).then((response) => response.data.data),
  departments: () => apiGet<Department[]>('/departments'),
  createDepartment: (input: { code: string; name: string }) =>
    apiPost<Department>('/departments', input),
  updateDepartment: (id: number, input: { isActive: boolean }) =>
    api.patch<ApiEnvelope<Department>>(`/departments/${id}`, input).then((response) => response.data.data),
  settings: () => apiGet<SystemSetting[]>('/settings'),
  updateSetting: (key: string, value: unknown) =>
    api.put<ApiEnvelope<SystemSetting>>(`/settings/${encodeURIComponent(key)}`, { value }).then((response) => response.data.data),
}
