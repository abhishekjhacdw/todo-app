// Defines protected application routes and the public auth callback route.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { useCallback, useState, useSyncExternalStore } from 'react'
import { AuthCallback } from './auth/callback'
import { RequireRole } from './auth/RequireRole'
import { SharedTaskList } from './pages/SharedTaskList'

function navigateTo(path) {
  window.history.replaceState({}, '', path)
  window.dispatchEvent(new Event('popstate'))
}

function useCurrentPath() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('popstate', onChange)
      return () => window.removeEventListener('popstate', onChange)
    },
    () => window.location.pathname,
  )
}

export function App() {
  const [queryClient] = useState(() => new QueryClient())
  const path = useCurrentPath()
  const navigate = useCallback((nextPath) => navigateTo(nextPath), [])

  if (path === '/auth/callback') {
    return React.createElement(AuthCallback, { navigate })
  }

  return React.createElement(
    QueryClientProvider,
    { client: queryClient },
    React.createElement(
      RequireRole,
      { roles: ['user'] },
      React.createElement(SharedTaskList),
    ),
  )
}
