import type { LoginInput, LoginResult, User } from '../models/user'
import { accessTokenKey, api, apiGet, apiPost } from './api'

export async function login(input: LoginInput): Promise<User> {
  const result = await apiPost<LoginResult>('/auth/login', input)
  window.localStorage.setItem(accessTokenKey, result.accessToken)
  return result.user
}

export async function getCurrentUser(): Promise<User> {
  return apiGet<User>('/auth/me')
}

export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout')
  } finally {
    window.localStorage.removeItem(accessTokenKey)
  }
}