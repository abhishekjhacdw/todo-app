// Verifies the Auth Kit route wiring around the application shell.
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, jest, test } from '@jest/globals'
import { App } from './App'

const mockSignOut = jest.fn()
const mockFinishSignIn = jest.fn()

jest.mock('./auth/RequireAuth', () => ({
  RequireAuth({ children }) {
    const react = jest.requireActual('react')
    return react.createElement('section', { 'data-testid': 'require-auth' }, children)
  },
}))

jest.mock('./auth/RequireRole', () => ({
  RequireRole({ children, roles }) {
    const react = jest.requireActual('react')
    return react.createElement(
      'section',
      { 'data-testid': 'require-auth', 'data-roles': roles.join(',') },
      children,
    )
  },
}))

jest.mock('./auth/callback', () => ({
  AuthCallback({ navigate }) {
    const react = jest.requireActual('react')
    return react.createElement(
      'button',
      { type: 'button', onClick: () => navigate('/') },
      'Callback route',
    )
  },
}))

jest.mock('./auth/useAuth', () => ({
  useAuth() {
    return {
      authFetch: jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue([]),
      }),
      hasRole: (role) => role === 'user',
      signOut: mockSignOut,
      finishSignIn: mockFinishSignIn,
    }
  },
}))

function setRoute(path) {
  window.history.replaceState({}, '', path)
}

beforeEach(() => {
  mockSignOut.mockClear()
  mockFinishSignIn.mockClear()
  setRoute('/')
})

test('AC-AUTH-003 keeps /auth/callback outside protected routes', async () => {
  // run f2c73246e6ad47a2a3a5e03b31c0f217, TASK-AUTH-000, AC-AUTH-003:
  // callback renders without RequireAuth so the AuthProvider can finish sign-in.
  setRoute('/auth/callback')

  render(React.createElement(App))

  expect(screen.getByRole('button', { name: 'Callback route' })).toBeInTheDocument()
  expect(screen.queryByTestId('require-auth')).not.toBeInTheDocument()
})

test('AC-AUTH-004 wraps app screens and signs out through the Auth Kit', async () => {
  // run f2c73246e6ad47a2a3a5e03b31c0f217, TASK-AUTH-000, AC-AUTH-004:
  // signed-in screens are inside RequireAuth and the shell calls useAuth().signOut.
  const user = userEvent.setup()

  render(React.createElement(App))
  await user.click(screen.getByRole('button', { name: 'Sign out' }))

  const boardHeading = screen.getByRole('heading', { name: 'Office todo board' })

  expect(screen.getByTestId('require-auth')).toBeInTheDocument()
  expect(boardHeading).toBeInTheDocument()
  expect(boardHeading.closest('[data-roles]')).toHaveAttribute(
    'data-roles',
    'user',
  )
  expect(mockSignOut).toHaveBeenCalledTimes(1)
})
