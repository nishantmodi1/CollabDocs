export interface User {
  id: string
  name: string
  email: string
  createdAt?: string
  updatedAt?: string
}

export interface AuthState {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean

  // actions
  setAuth: (user: User, token: string) => void
  setToken: (token: string) => void
  logout: () => void
}

export interface SignupBody {
  name: string
  email: string
  password: string
}

export interface LoginBody {
  email: string
  password: string
}

export interface AuthResponse {
  success: boolean
  accessToken: string
  user: User
}