import { useEffect } from 'react'
import type { PropsWithChildren } from 'react'
import { AccessDenied } from './AccessDenied'
import { useAuth } from './useAuth'

export function RequireAuth({ children }: PropsWithChildren) {
  const { status, user, signIn } = useAuth()
  useEffect(() => {
    if (status === 'anonymous') void signIn()
  }, [status, signIn])

  if (status === 'error') return <p role="alert">Sign-in failed.</p>
  if (status === 'denied') return <AccessDenied />
  if (status === 'signed-out') {
    return <p>Signed out. <button type="button" onClick={() => void signIn()}>Sign in</button></p>
  }
  if (!user) return <p role="status">Signing in…</p>
  if (user.roles.length === 0) return <AccessDenied />
  return <>{children}</>
}
