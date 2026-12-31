import { createContext, useContext } from 'react'

export type AppUser = {
  sub: string
  email: string | null
  name: string | null
  roles: string[]
}

export type AuthState =
  | { status: 'loading' | 'anonymous' | 'signed-out' | 'denied'; user: null }
  | { status: 'error'; user: null; message: string }
  | { status: 'ready'; user: AppUser }

export type AuthContextValue = AuthState & {
  roles: readonly string[]
  hasRole: (role: string) => boolean
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  finishSignIn: (navigate: (path: string) => void) => Promise<void>
  authFetch: (input: string | URL, init?: RequestInit) => Promise<Response>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth requires AuthProvider')
  return auth
}
