export type UserRole =
  | 'admin'
  | 'receptionist'
  | 'doctor'
  | 'nurse'
  | 'pharmacist'
  | 'lab_technician'
  | 'accountant'

export interface User {
  id: number
  email: string
  role: UserRole
  firstName: string
  lastName: string
  phone: string | null
  isActive?: boolean
}

export interface LoginInput {
  email: string
  password: string
}

export interface LoginResult {
  user: User
  accessToken: string
}