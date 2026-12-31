// Verifies the shared task-list screen behavior.
import React from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, jest, test } from '@jest/globals'
import { App } from '../App'

const mockSignOut = jest.fn()
let serverTasks = []
let nextId = 1

jest.mock('../auth/RequireAuth', () => ({
  RequireAuth({ children }) {
    const react = jest.requireActual('react')
    return react.createElement('section', { 'data-testid': 'require-auth' }, children)
  },
}))

jest.mock('../auth/RequireRole', () => ({
  RequireRole({ children, roles }) {
    const react = jest.requireActual('react')
    return react.createElement(
      'section',
      { 'data-testid': 'require-auth', 'data-roles': roles.join(',') },
      children,
    )
  },
}))

jest.mock('../auth/callback', () => ({
  AuthCallback({ navigate }) {
    const react = jest.requireActual('react')
    return react.createElement(
      'button',
      { type: 'button', onClick: () => navigate('/') },
      'Callback route',
    )
  },
}))

function makeTask(title, isDone = false) {
  const task = {
    id: nextId,
    title,
    is_done: isDone,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }
  nextId += 1
  return task
}

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  }
}

const mockAuthFetch = jest.fn(async (path, options = {}) => {
  if (options.method === 'POST') {
    const payload = JSON.parse(options.body)
    const createdTask = makeTask(payload.title)
    serverTasks = [...serverTasks, createdTask]
    return response(createdTask, 201)
  }

  if (options.method === 'PATCH') {
    const taskId = Number(path.split('/').at(-1))
    const payload = JSON.parse(options.body)
    serverTasks = serverTasks.map((task) => (
      task.id === taskId ? { ...task, ...payload } : task
    ))
    return response(serverTasks.find((task) => task.id === taskId))
  }

  if (options.method === 'DELETE') {
    const taskId = Number(path.split('/').at(-1))
    serverTasks = serverTasks.filter((task) => task.id !== taskId)
    return { ok: true, status: 204, json: jest.fn() }
  }

  const status = new URLSearchParams(path.split('?').at(1)).get('status') ?? 'all'
  const filteredTasks = serverTasks.filter((task) => {
    if (status === 'open') {
      return !task.is_done
    }
    if (status === 'done') {
      return task.is_done
    }
    return true
  })
  return response(filteredTasks)
})

jest.mock('../auth/useAuth', () => ({
  useAuth() {
    return {
      authFetch: mockAuthFetch,
      hasRole: (role) => role === 'user',
      signOut: mockSignOut,
    }
  },
}))

function setRoute(path) {
  window.history.replaceState({}, '', path)
}

function taskItemFor(title) {
  return screen.getByText(title).closest('.task-item')
}

beforeEach(() => {
  mockAuthFetch.mockClear()
  mockSignOut.mockClear()
  nextId = 1
  serverTasks = [
    makeTask('Order printer paper for copy room'),
    makeTask('Update lobby bulletin board', true),
  ]
  setRoute('/')
})

test('AC-011 renders the signed-in office task board copy for user role', async () => {
  /**
   * feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-003 ac_id=AC-011 verifies required signed-in board text.
   */
  render(React.createElement(App))

  const boardHeading = await screen.findByRole('heading', { name: 'Office todo board' })

  expect(boardHeading).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Create a shared task' })).toBeInTheDocument()
  expect(screen.getByLabelText('Task title')).toBeRequired()
  expect(screen.getByRole('button', { name: 'Add task' })).toBeInTheDocument()
  expect(screen.getByText('Do not enter personal data in task titles')).toBeInTheDocument()
  expect(boardHeading.closest('[data-roles]')).toHaveAttribute(
    'data-roles',
    'user',
  )
})

test('AC-012 blocks empty and whitespace-only task submissions', async () => {
  /**
   * feature_id=REQ-003 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-003 ac_id=AC-012 verifies empty titles stay client-side.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  const input = await screen.findByLabelText('Task title')
  expect(input).toHaveAttribute('placeholder', '<task title>')

  await user.click(screen.getByRole('button', { name: 'Add task' }))
  await user.type(input, '   ')
  await user.click(screen.getByRole('button', { name: 'Add task' }))

  expect(mockAuthFetch.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(0)
  expect(screen.getByText('Task title is required.')).toBeInTheDocument()
})

test('AC-013 creates a non-empty task and shows it with Open status', async () => {
  /**
   * feature_id=REQ-003 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-003 ac_id=AC-013 verifies add task displays Open row.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  await user.type(await screen.findByLabelText('Task title'), 'Refill first aid cabinet')
  await user.click(screen.getByRole('button', { name: 'Add task' }))

  const row = await screen.findByText('Refill first aid cabinet')
  expect(row.closest('.task-item')).toHaveTextContent('Open')
  expect(mockAuthFetch.mock.calls.some(([path, options]) => (
    path === '/api/tasks' && options?.method === 'POST'
  ))).toBe(true)
})

test('AC-014 filters All, Open, and Done task views with exact headings', async () => {
  /**
   * feature_id=REQ-005 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-003 ac_id=AC-014 verifies exact filter headings and rows.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  expect(await screen.findByRole('heading', { name: 'All tasks' })).toBeInTheDocument()
  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  expect(await screen.findByText('Update lobby bulletin board')).toBeInTheDocument()

  await user.click(within(screen.getByRole('tablist')).getByRole('tab', { name: /Open tasks/u }))
  expect(await screen.findByRole('heading', { name: 'Open tasks' })).toBeInTheDocument()
  expect(screen.getByText('Order printer paper for copy room')).toBeInTheDocument()
  expect(screen.queryByText('Update lobby bulletin board')).not.toBeInTheDocument()

  await user.click(within(screen.getByRole('tablist')).getByRole('tab', { name: /Done tasks/u }))
  expect(await screen.findByRole('heading', { name: 'Done tasks' })).toBeInTheDocument()
  expect(screen.queryByText('Order printer paper for copy room')).not.toBeInTheDocument()
  expect(screen.getByText('Update lobby bulletin board')).toBeInTheDocument()
})

test('AC-015 reloads tasks from the backend after page refresh', async () => {
  /**
   * feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-003 ac_id=AC-015 verifies mount fetch preserves saved state.
   */
  const firstRender = render(React.createElement(App))
  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  firstRender.unmount()

  serverTasks = [makeTask('Post updated conference room schedule')]
  render(React.createElement(App))

  expect(await screen.findByText('Post updated conference room schedule')).toBeInTheDocument()
  await waitFor(() => {
    expect(screen.queryByText('Order printer paper for copy room')).not.toBeInTheDocument()
  })
  expect(mockAuthFetch.mock.calls.filter(([path]) => path === '/api/tasks?status=all').length)
    .toBeGreaterThanOrEqual(2)
})

test('AC-016 chooses Edit and sees the Edit task title dialog', async () => {
  /**
   * feature_id=REQ-002 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-004 ac_id=AC-016 verifies Edit opens required dialog controls.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Edit' }),
  )

  const dialog = screen.getByRole('dialog', { name: 'Edit task title' })
  expect(dialog).toBeInTheDocument()
  expect(within(dialog).getByLabelText('Task title')).toBeRequired()
  expect(within(dialog).getByRole('button', { name: '\u00d7' })).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
})

test('AC-017 saves Task title changes and keeps them after page refresh', async () => {
  /**
   * feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-004 ac_id=AC-017 verifies edited titles persist through API reload.
   */
  const user = userEvent.setup()
  const firstRender = render(React.createElement(App))

  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Edit' }),
  )
  const dialog = screen.getByRole('dialog', { name: 'Edit task title' })
  const input = within(dialog).getByLabelText('Task title')
  await user.clear(input)
  await user.type(input, 'Restock break room tea')
  await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByText('Restock break room tea')).toBeInTheDocument()
  expect(screen.queryByText('Order printer paper for copy room')).not.toBeInTheDocument()
  expect(mockAuthFetch.mock.calls.some(([path, options]) => (
    path === '/api/tasks/1' && options?.method === 'PATCH'
  ))).toBe(true)

  firstRender.unmount()
  render(React.createElement(App))

  expect(await screen.findByText('Restock break room tea')).toBeInTheDocument()
  expect(screen.queryByText('Order printer paper for copy room')).not.toBeInTheDocument()
})

test('AC-018 Cancel or \u00d7 closes Edit task title without changing the title', async () => {
  /**
   * feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-004 ac_id=AC-018 verifies edit cancellation does not patch data.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Edit' }),
  )
  let dialog = screen.getByRole('dialog', { name: 'Edit task title' })
  await user.clear(within(dialog).getByLabelText('Task title'))
  await user.type(within(dialog).getByLabelText('Task title'), 'Draft new lobby sign copy')
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

  expect(screen.queryByRole('dialog', { name: 'Edit task title' })).not.toBeInTheDocument()
  expect(screen.getByText('Order printer paper for copy room')).toBeInTheDocument()
  expect(screen.queryByText('Draft new lobby sign copy')).not.toBeInTheDocument()

  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Edit' }),
  )
  dialog = screen.getByRole('dialog', { name: 'Edit task title' })
  await user.clear(within(dialog).getByLabelText('Task title'))
  await user.type(within(dialog).getByLabelText('Task title'), 'Draft new lobby sign copy')
  await user.click(within(dialog).getByRole('button', { name: '\u00d7' }))

  expect(screen.queryByRole('dialog', { name: 'Edit task title' })).not.toBeInTheDocument()
  expect(screen.getByText('Order printer paper for copy room')).toBeInTheDocument()
  expect(mockAuthFetch.mock.calls.some(([, options]) => options?.method === 'PATCH')).toBe(false)
})

test('AC-019 chooses Delete and sees the Delete this task dialog', async () => {
  /**
   * feature_id=REQ-002 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-004 ac_id=AC-019 verifies Delete opens required dialog controls.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Delete' }),
  )

  const dialog = screen.getByRole('dialog', { name: 'Delete this task?' })
  expect(dialog).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: '\u00d7' })).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Delete task' })).toBeInTheDocument()
})

test('AC-020 deletes a task and keeps it absent after page refresh', async () => {
  /**
   * feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-004 ac_id=AC-020 verifies deleted tasks stay absent after reload.
   */
  const user = userEvent.setup()
  const firstRender = render(React.createElement(App))

  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Delete' }),
  )
  await user.click(
    within(screen.getByRole('dialog', { name: 'Delete this task?' }))
      .getByRole('button', { name: 'Delete task' }),
  )

  await waitFor(() => {
    expect(screen.queryByText('Order printer paper for copy room')).not.toBeInTheDocument()
  })
  expect(mockAuthFetch.mock.calls.some(([path, options]) => (
    path === '/api/tasks/1' && options?.method === 'DELETE'
  ))).toBe(true)

  firstRender.unmount()
  render(React.createElement(App))

  await screen.findByText('Update lobby bulletin board')
  expect(screen.queryByText('Order printer paper for copy room')).not.toBeInTheDocument()
})

test('AC-021 Cancel or \u00d7 closes Delete this task without deleting the task', async () => {
  /**
   * feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-004 ac_id=AC-021 verifies delete cancellation keeps task data.
   */
  const user = userEvent.setup()
  render(React.createElement(App))

  expect(await screen.findByText('Order printer paper for copy room')).toBeInTheDocument()
  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Delete' }),
  )
  await user.click(
    within(screen.getByRole('dialog', { name: 'Delete this task?' }))
      .getByRole('button', { name: 'Cancel' }),
  )

  expect(screen.queryByRole('dialog', { name: 'Delete this task?' })).not.toBeInTheDocument()
  expect(screen.getByText('Order printer paper for copy room')).toBeInTheDocument()

  await user.click(
    within(taskItemFor('Order printer paper for copy room')).getByRole('button', { name: 'Delete' }),
  )
  await user.click(
    within(screen.getByRole('dialog', { name: 'Delete this task?' }))
      .getByRole('button', { name: '\u00d7' }),
  )

  expect(screen.queryByRole('dialog', { name: 'Delete this task?' })).not.toBeInTheDocument()
  expect(screen.getByText('Order printer paper for copy room')).toBeInTheDocument()
  expect(mockAuthFetch.mock.calls.some(([, options]) => options?.method === 'DELETE')).toBe(false)
})
