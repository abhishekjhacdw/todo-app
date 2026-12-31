// Verifies shared task-list component workflows.
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import { SharedTaskList } from '../../../pages/SharedTaskList'

const mockSignOut = jest.fn()
let serverTasks = []
let nextId = 1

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

async function handleTaskRequest(path, options = {}) {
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
}

const mockAuthFetch = jest.fn(handleTaskRequest)

jest.mock('../../../auth/useAuth', () => ({
  useAuth() {
    return {
      authFetch: mockAuthFetch,
      signOut: mockSignOut,
    }
  },
}))

function renderSharedTaskList() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  return render(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(SharedTaskList),
    ),
  )
}

function taskItemFor(title) {
  return screen.getByText(title).closest('.task-item')
}

beforeEach(() => {
  mockAuthFetch.mockReset()
  mockAuthFetch.mockImplementation(handleTaskRequest)
  mockSignOut.mockClear()
  nextId = 1
  serverTasks = [
    makeTask('Prepare operations handoff'),
    makeTask('Refresh team calendar', true),
  ]
  window.history.replaceState({}, '', '/')
  jest.spyOn(Storage.prototype, 'getItem')
  jest.spyOn(Storage.prototype, 'setItem')
})

afterEach(() => {
  jest.restoreAllMocks()
})

test('AC-023 renders exact office board wording and task title hint', async () => {
  /**
   * feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies prototype wording and placeholder.
   */
  renderSharedTaskList()

  expect(await screen.findByRole('heading', { name: 'Office todo board' })).toBeInTheDocument()
  expect(screen.getByText('Shared office team page')).toBeInTheDocument()
  expect(screen.getByText('Office team page')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Create a shared task' })).toBeInTheDocument()
  expect(screen.getByLabelText('Task title')).toHaveAttribute('placeholder', '<task title>')
  expect(screen.getByRole('button', { name: 'Add task' })).toBeInTheDocument()
})

test('AC-023 adds a task without browser-storage persistence', async () => {
  /**
   * feature_id=REQ-003 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies add flow and no browser storage.
   */
  const user = userEvent.setup()
  renderSharedTaskList()

  await user.type(await screen.findByLabelText('Task title'), 'Review printer queue')
  await user.click(screen.getByRole('button', { name: 'Add task' }))

  expect(await screen.findByText('Review printer queue')).toBeInTheDocument()
  expect(mockAuthFetch.mock.calls.some(([path, options]) => (
    path === '/api/tasks' && options?.method === 'POST'
  ))).toBe(true)
  expect(window.localStorage.getItem).not.toHaveBeenCalled()
  expect(window.localStorage.setItem).not.toHaveBeenCalled()
})

test('AC-023 filters exact headings for all open and done task views', async () => {
  /**
   * feature_id=REQ-005 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies filter headings and rows.
   */
  const user = userEvent.setup()
  renderSharedTaskList()

  expect(await screen.findByRole('heading', { name: 'All tasks' })).toBeInTheDocument()
  expect(await screen.findByText('Prepare operations handoff')).toBeInTheDocument()
  expect(await screen.findByText('Refresh team calendar')).toBeInTheDocument()

  await user.click(within(screen.getByRole('tablist')).getByRole('tab', { name: /Open tasks/u }))
  expect(await screen.findByRole('heading', { name: 'Open tasks' })).toBeInTheDocument()
  expect(await screen.findByText('Prepare operations handoff')).toBeInTheDocument()
  await waitFor(() => {
    expect(screen.queryByText('Refresh team calendar')).not.toBeInTheDocument()
  })

  await user.click(within(screen.getByRole('tablist')).getByRole('tab', { name: /Done tasks/u }))
  expect(await screen.findByRole('heading', { name: 'Done tasks' })).toBeInTheDocument()
  expect(await screen.findByText('Refresh team calendar')).toBeInTheDocument()
  await waitFor(() => {
    expect(screen.queryByText('Prepare operations handoff')).not.toBeInTheDocument()
  })
})

test('AC-023 marks tasks done and not done through the task API', async () => {
  /**
   * feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies Mark done and Mark not done.
   */
  const user = userEvent.setup()
  renderSharedTaskList()

  await screen.findByText('Prepare operations handoff')
  await user.click(
    within(taskItemFor('Prepare operations handoff')).getByRole('button', { name: 'Mark done' }),
  )
  await waitFor(() => {
    expect(within(taskItemFor('Prepare operations handoff')).getByText('Done')).toBeInTheDocument()
  })

  await user.click(
    within(taskItemFor('Prepare operations handoff')).getByRole(
      'button',
      { name: 'Mark not done' },
    ),
  )
  await waitFor(() => {
    expect(within(taskItemFor('Prepare operations handoff')).getByText('Open')).toBeInTheDocument()
  })
})

test('AC-023 shows error and empty states', async () => {
  /**
   * feature_id=REQ-007 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies error and empty list states.
   */
  mockAuthFetch.mockRejectedValue(new Error('Task request failed with status 500'))
  const firstRender = renderSharedTaskList()

  expect(await screen.findByRole('alert')).toHaveTextContent('Error')
  expect(screen.getByText('Task request failed with status 500')).toBeInTheDocument()
  firstRender.unmount()

  mockAuthFetch.mockReset()
  serverTasks = []
  mockAuthFetch.mockImplementation(async () => response([]))
  renderSharedTaskList()

  expect(await screen.findByText('No tasks')).toBeInTheDocument()
  expect(screen.getByText('Use the task-title input to add a new open task.')).toBeInTheDocument()
})
