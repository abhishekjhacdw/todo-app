import { useEffect } from 'react'
import { useAuth } from './useAuth'

export function AuthCallback({ navigate }: { navigate: (path: string) => void }) {
  const { status, finishSignIn } = useAuth()
  useEffect(() => {
    if (status === 'anonymous') void finishSignIn(navigate)
  }, [status, finishSignIn, navigate])
  if (status === 'error') return <p role="alert">Sign-in failed.</p>
  return <p role="status">Signing in…</p>
}
