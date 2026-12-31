import type { PropsWithChildren } from 'react'
import { AccessDenied } from './AccessDenied'
import { RequireAuth } from './RequireAuth'
import { useAuth } from './useAuth'

export function RequireRole({ roles, children }: PropsWithChildren<{ roles: readonly string[] }>) {
  const { hasRole } = useAuth()
  return <RequireAuth>{roles.some(hasRole) ? children : <AccessDenied />}</RequireAuth>
}
