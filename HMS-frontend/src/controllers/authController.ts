import type { LoginInput, User } from '../models/user'
import { accessTokenKey } from '../services/api'
import { getCurrentUser, login, logout } from '../services/authService'

export const authController = {
  login: (input: LoginInput) => login(input),
  currentUser: (): Promise<User> => getCurrentUser(),
  logout: () => logout(),
  isAuthenticated: () => Boolean(window.localStorage.getItem(accessTokenKey)),
}