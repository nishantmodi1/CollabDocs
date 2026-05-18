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

// ── Collaborator (populated from DB) ──────────────────────
export interface Collaborator {
  _id: string
  name: string
  email: string
}

// ── Document Types ────────────────────────────────────────
// ── Document list item (no content — too heavy) ───────────
export interface Doc {
  _id: string
  title: string
  roomId: string
  fileSize: number
  // owner: { name: string; email: string }
  owner: Collaborator // populated owner object
  collaborators: Collaborator[] // populated collaborators
  createdAt: string
  updatedAt: string
}

export interface DocDetail extends Doc {
  content: string   // full content — only in single doc fetch
}