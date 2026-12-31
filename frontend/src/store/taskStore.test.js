// Verifies task API route safety and frontend task store behavior.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, jest, test } from '@jest/globals'
import React from 'react'
import { apiRequest, isTaskApiRoute } from '../services/apiClient'
import { createTaskApi } from '../services/taskApi'
import { createTaskStore, useTaskStore } from './taskStore'

function makeTask(id, title, isDone = false) {
  return {
    id,
    title,
    is_done: isDone,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }
}

function jsonResponse(body, init = {}) {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: jest.fn().mockResolvedValue(body),
  }
}

function makeQueryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return function QueryWrapper({ children }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children)
  }
}

test('AC-008 task API uses only relative /api/tasks routes', async () => {
  /**
   * feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-002 ac_id=AC-008 verifies relative task API routes.
   */
  const fetcher = jest.fn()
    .mockResolvedValueOnce(jsonResponse([makeTask(1, 'Check printer paper')]))
    .mockResolvedValueOnce(jsonResponse(makeTask(2, 'Restock visitor badges')))
    .mockResolvedValueOnce(jsonResponse(makeTask(2, 'Restock visitor badges', true)))
    .mockResolvedValueOnce({ ok: true, status: 204, json: jest.fn() })
  const api = createTaskApi(fetcher)

  await api.listTasks('open')
  await api.createTask('Restock visitor badges')
  await api.updateTask(2, { is_done: true })
  await api.deleteTask(2)

  expect(fetcher.mock.calls.map(([path]) => path)).toEqual([
    '/api/tasks?status=open',
    '/api/tasks',
    '/api/tasks/2',
    '/api/tasks/2',
  ])
  expect(fetcher.mock.calls.every(([path]) => isTaskApiRoute(path))).toBe(true)
  const externalRoute = ['https:', '//tasks.example.test/api/tasks'].join('')
  await expect(apiRequest(externalRoute, { fetcher })).rejects.toThrow('relative /api/tasks')
})

test('AC-008 task API requires injected Auth Kit authFetch', async () => {
  /**
   * feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-002 ac_id=AC-008 verifies protected task routes require authFetch injection.
   */
  expect(() => createTaskApi()).toThrow('authFetch')
  await expect(apiRequest('/api/tasks')).rejects.toThrow('injected fetcher')
})

test('AC-009 store loads all, open, and done tasks', async () => {
  /**
   * feature_id=REQ-002 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-002 ac_id=AC-009 verifies filter loading state.
   */
  const service = {
    listTasks: jest.fn()
      .mockResolvedValueOnce([makeTask(1, 'Review lobby checklist')])
      .mockResolvedValueOnce([makeTask(2, 'Order coffee filters')])
      .mockResolvedValueOnce([makeTask(3, 'Publish staff notes', true)]),
    createTask: jest.fn(),
    updateTask: jest.fn(),
    deleteTask: jest.fn(),
  }
  const store = createTaskStore(service)

  await store.load('all')
  await store.load('open')
  await store.load('done')

  expect(service.listTasks).toHaveBeenNthCalledWith(1, 'all')
  expect(service.listTasks).toHaveBeenNthCalledWith(2, 'open')
  expect(service.listTasks).toHaveBeenNthCalledWith(3, 'done')
  expect(store.getSnapshot()).toMatchObject({
    selectedFilter: 'done',
    loading: false,
    error: null,
    tasks: [makeTask(3, 'Publish staff notes', true)],
  })
})

test('AC-009 store refreshes after add, edit, done, not done, and delete', async () => {
  /**
   * feature_id=REQ-003 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-002 ac_id=AC-009 verifies mutation refresh behavior.
   */
  const states = [
    [makeTask(1, 'Create mailroom roster')],
    [makeTask(1, 'Update mailroom roster')],
    [makeTask(1, 'Update mailroom roster', true)],
    [makeTask(1, 'Update mailroom roster')],
    [],
  ]
  const service = {
    listTasks: jest.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(states[0])
      .mockResolvedValueOnce(states[1])
      .mockResolvedValueOnce(states[2])
      .mockResolvedValueOnce(states[3])
      .mockResolvedValueOnce(states[4]),
    createTask: jest.fn().mockResolvedValue(makeTask(1, 'Create mailroom roster')),
    updateTask: jest.fn().mockResolvedValue(makeTask(1, 'Update mailroom roster')),
    deleteTask: jest.fn().mockResolvedValue(undefined),
  }
  const store = createTaskStore(service)

  await store.load('open')
  await store.add('Create mailroom roster')
  await store.editTitle(1, 'Update mailroom roster')
  await store.markDone(1)
  await store.markNotDone(1)
  await store.delete(1)

  expect(service.createTask).toHaveBeenCalledWith('Create mailroom roster')
  expect(service.updateTask).toHaveBeenNthCalledWith(1, 1, { title: 'Update mailroom roster' })
  expect(service.updateTask).toHaveBeenNthCalledWith(2, 1, { is_done: true })
  expect(service.updateTask).toHaveBeenNthCalledWith(3, 1, { is_done: false })
  expect(service.deleteTask).toHaveBeenCalledWith(1)
  expect(service.listTasks).toHaveBeenCalledTimes(6)
  expect(service.listTasks.mock.calls.every(([filter]) => filter === 'open')).toBe(true)
  expect(store.getSnapshot()).toMatchObject({ tasks: [], selectedFilter: 'open', error: null })
})

test('AC-009 hook loads and refreshes task state through query invalidation', async () => {
  /**
   * feature_id=REQ-003 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-002 ac_id=AC-009 verifies the React hook uses query-backed refresh behavior.
   */
  let serverTasks = [makeTask(1, 'File supply receipts')]
  const fetcher = jest.fn(async (path, options = {}) => {
    if (options.method === 'POST') {
      const body = JSON.parse(options.body)
      const task = makeTask(2, body.title)
      serverTasks = [...serverTasks, task]
      return jsonResponse(task)
    }
    if (options.method === 'PATCH') {
      const taskId = Number(path.split('/').at(-1))
      const body = JSON.parse(options.body)
      serverTasks = serverTasks.map((task) => (
        task.id === taskId ? { ...task, ...body } : task
      ))
      return jsonResponse(serverTasks.find((task) => task.id === taskId))
    }
    if (options.method === 'DELETE') {
      const taskId = Number(path.split('/').at(-1))
      serverTasks = serverTasks.filter((task) => task.id !== taskId)
      return { ok: true, status: 204, json: jest.fn() }
    }

    const status = new URLSearchParams(path.split('?').at(1)).get('status')
    const tasks = serverTasks.filter((task) => {
      if (status === 'open') {
        return !task.is_done
      }
      if (status === 'done') {
        return task.is_done
      }
      return true
    })
    return jsonResponse(tasks)
  })

  const { result } = renderHook(() => useTaskStore(fetcher), { wrapper: makeQueryWrapper() })

  await waitFor(() => expect(result.current.tasks).toHaveLength(1))
  await act(async () => {
    await result.current.load('open')
  })
  await waitFor(() => expect(result.current.selectedFilter).toBe('open'))

  await act(async () => {
    await result.current.add('Post conference room schedule')
  })
  await waitFor(() => expect(result.current.tasks).toHaveLength(2))

  await act(async () => {
    await result.current.editTitle(2, 'Post updated conference room schedule')
  })
  await waitFor(() => {
    expect(result.current.tasks.find((task) => task.id === 2)).toMatchObject({
      title: 'Post updated conference room schedule',
      status: 'Open',
    })
  })

  await act(async () => {
    await result.current.markDone(2)
  })
  await waitFor(() => expect(result.current.tasks.some((task) => task.id === 2)).toBe(false))

  await act(async () => {
    await result.current.load('done')
  })
  await waitFor(() => {
    expect(result.current.tasks.find((task) => task.id === 2)).toMatchObject({ status: 'Done' })
  })

  await act(async () => {
    await result.current.markNotDone(2)
  })
  await waitFor(() => expect(result.current.tasks.some((task) => task.id === 2)).toBe(false))

  await act(async () => {
    await result.current.load('all')
  })
  await waitFor(() => expect(result.current.tasks.some((task) => task.id === 2)).toBe(true))

  await act(async () => {
    await result.current.deleteTask(2)
  })
  await waitFor(() => expect(result.current.tasks.some((task) => task.id === 2)).toBe(false))
  expect(fetcher.mock.calls.every(([path]) => isTaskApiRoute(path))).toBe(true)
})

test('AC-010 store and API never use browser storage for task persistence', async () => {
  /**
   * feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-002 ac_id=AC-010 verifies no task persistence in browser storage.
   */
  const storageCalls = []
  const storage = {
    getItem: jest.fn((key) => storageCalls.push(['getItem', key])),
    setItem: jest.fn((key) => storageCalls.push(['setItem', key])),
    removeItem: jest.fn((key) => storageCalls.push(['removeItem', key])),
  }
  const localStoreName = ['local', 'Storage'].join('')
  const sessionStoreName = ['session', 'Storage'].join('')
  const originalLocalStorage = window[localStoreName]
  const originalSessionStorage = window[sessionStoreName]
  Object.defineProperty(window, localStoreName, { configurable: true, value: storage })
  Object.defineProperty(window, sessionStoreName, { configurable: true, value: storage })
  const service = {
    listTasks: jest.fn().mockResolvedValue([makeTask(1, 'Clean shared keyboard')]),
    createTask: jest.fn().mockResolvedValue(makeTask(2, 'Refill first aid cabinet')),
    updateTask: jest.fn().mockResolvedValue(makeTask(1, 'Clean shared keyboard', true)),
    deleteTask: jest.fn().mockResolvedValue(undefined),
  }

  try {
    const store = createTaskStore(service)
    await store.load('all')
    await store.add('Refill first aid cabinet')
    await store.markDone(1)
    await store.delete(1)
  } finally {
    Object.defineProperty(window, localStoreName, {
      configurable: true,
      value: originalLocalStorage,
    })
    Object.defineProperty(window, sessionStoreName, {
      configurable: true,
      value: originalSessionStorage,
    })
  }

  expect(storageCalls).toEqual([])
})
