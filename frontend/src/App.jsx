// Defines protected application routes and the public auth callback route.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { useCallback, useSyncExternalStore } from 'react'
import { AuthCallback } from './auth/callback'
import { RequireAuth } from './auth/RequireAuth'
import { useAuth } from './auth/useAuth'

const queryClient = new QueryClient()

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

function SignedInShell() {
  const { signOut } = useAuth()

  return React.createElement(
    'main',
    { className: 'app-shell' },
    React.createElement(
      'header',
      { className: 'app-header' },
      React.createElement(
        'div',
        null,
        React.createElement('p', { className: 'eyebrow' }, 'Shared office team page'),
        React.createElement('h1', null, 'Tasks'),
      ),
      React.createElement(
        'button',
        { type: 'button', className: 'sign-out-button', onClick: () => void signOut() },
        'Sign out',
      ),
    ),
    React.createElement(
      'section',
      { className: 'task-panel', 'aria-labelledby': 'task-list-heading' },
      React.createElement('h2', { id: 'task-list-heading' }, 'Shared task list'),
      React.createElement(
        'p',
        null,
        'Task management will appear here as the next feature tasks are added.',
      ),
    ),
  )
}

export function App() {
  const path = useCurrentPath()
  const navigate = useCallback((nextPath) => navigateTo(nextPath), [])

  if (path === '/auth/callback') {
    return React.createElement(AuthCallback, { navigate })
  }

  return React.createElement(
    QueryClientProvider,
    { client: queryClient },
    React.createElement(
      RequireAuth,
      null,
      React.createElement(SignedInShell),
    ),
  )
}
