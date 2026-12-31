// Verifies the application entry wiring through the Auth Provider.
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { AuthProvider } from './auth/AuthProvider'
import { App } from './App'

jest.mock('oidc-client-ts', () => ({
  InMemoryWebStorage: class InMemoryWebStorage {},
  WebStorageStateStore: class WebStorageStateStore {
    constructor(options) {
      this.options = options
    }
  },
  UserManager: class UserManager {},
}))

function jsonResponse(body) {
  return Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve(body),
  })
}

const originalFetch = globalThis.fetch

beforeEach(() => {
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  jest.restoreAllMocks()
  if (originalFetch === undefined) {
    delete globalThis.fetch
  } else {
    globalThis.fetch = originalFetch
  }
})

test('AC-AUTH-003 loads sign-in mode from /api/auth/config before protected routing proceeds', async () => {
  // run f2c73246e6ad47a2a3a5e03b31c0f217, TASK-AUTH-000, AC-AUTH-003:
  // AuthProvider requests the public config endpoint, learns dev mode, then allows App through RequireAuth.
  const fetchMock = jest.fn((url) => {
    if (url === '/api/auth/config') {
      return jsonResponse({ auth_mode: 'dev' })
    }
    if (url === '/api/auth/me') {
      return jsonResponse({
        sub: 'dev-user',
        email: 'dev@example.test',
        name: 'Development User',
        roles: ['user'],
      })
    }
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) })
  })
  globalThis.fetch = fetchMock

  render(
    React.createElement(
      AuthProvider,
      null,
      React.createElement(App),
    ),
  )

  expect(await screen.findByRole('heading', { name: 'Office todo board' })).toBeInTheDocument()
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/auth/config',
    expect.objectContaining({ cache: 'no-store', redirect: 'error' }),
  ))
  expect(fetchMock.mock.calls.map(([url]) => url).slice(0, 2)).toEqual(['/api/auth/config', '/api/auth/me'])
})
