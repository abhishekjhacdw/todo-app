// Manages task list state and mutation refreshes for the React app.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { createTaskApi } from '../services/taskApi'

export const TASK_FILTERS = ['all', 'open', 'done']

const initialState = {
  tasks: [],
  selectedFilter: 'all',
  loading: false,
  error: null,
}

function ensureFilter(filter) {
  if (!TASK_FILTERS.includes(filter)) {
    throw new Error('Task filter must be all, open, or done')
  }
}

function messageFromError(error) {
  return error instanceof Error ? error.message : 'Task action failed'
}

export function createTaskStore(taskService) {
  const listeners = new Set()
  let state = initialState

  function emit() {
    listeners.forEach((listener) => listener())
  }

  function setState(nextState) {
    state = { ...state, ...nextState }
    emit()
  }

  async function runTaskAction(action) {
    setState({ loading: true, error: null })
    try {
      await action()
      const tasks = await taskService.listTasks(state.selectedFilter)
      setState({ tasks, loading: false, error: null })
      return tasks
    } catch (error) {
      setState({ loading: false, error: messageFromError(error) })
      throw error
    }
  }

  const store = {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    getSnapshot() {
      return state
    },

    async load(filter = state.selectedFilter) {
      ensureFilter(filter)
      setState({ selectedFilter: filter, loading: true, error: null })
      try {
        const tasks = await taskService.listTasks(filter)
        setState({ tasks, loading: false, error: null })
        return tasks
      } catch (error) {
        setState({ loading: false, error: messageFromError(error) })
        throw error
      }
    },

    refresh() {
      return store.load(state.selectedFilter)
    },

    add(title) {
      return runTaskAction(() => taskService.createTask(title))
    },

    editTitle(taskId, title) {
      return runTaskAction(() => taskService.updateTask(taskId, { title }))
    },

    markDone(taskId) {
      return runTaskAction(() => taskService.updateTask(taskId, { is_done: true }))
    },

    markNotDone(taskId) {
      return runTaskAction(() => taskService.updateTask(taskId, { is_done: false }))
    },

    delete(taskId) {
      return runTaskAction(() => taskService.deleteTask(taskId))
    },
  }

  return store
}

export function useTaskStore(authFetch) {
  const queryClient = useQueryClient()
  const taskService = useMemo(() => createTaskApi(authFetch), [authFetch])
  const [selectedFilter, setSelectedFilter] = useState('all')
  const taskQueryKey = useMemo(() => ['tasks', selectedFilter], [selectedFilter])
  const taskQuery = useQuery({
    queryKey: taskQueryKey,
    queryFn: ({ signal }) => taskService.listTasks(selectedFilter, { signal }),
  })

  const refreshTasks = async () => {
    await queryClient.invalidateQueries({ queryKey: ['tasks'] })
  }

  const createMutation = useMutation({
    mutationFn: (title) => taskService.createTask(title),
    onSuccess: refreshTasks,
  })
  const updateMutation = useMutation({
    mutationFn: ({ taskId, payload }) => taskService.updateTask(taskId, payload),
    onSuccess: refreshTasks,
  })
  const deleteMutation = useMutation({
    mutationFn: (taskId) => taskService.deleteTask(taskId),
    onSuccess: refreshTasks,
  })

  const mutations = [createMutation, updateMutation, deleteMutation]
  const mutationError = mutations.find((mutation) => mutation.error)?.error
  const mutationPending = mutations.some((mutation) => mutation.isPending)
  const error = messageFromError(taskQuery.error ?? mutationError)

  return {
    tasks: taskQuery.data ?? [],
    selectedFilter,
    loading: taskQuery.isLoading || taskQuery.isFetching || mutationPending,
    error: taskQuery.error || mutationError ? error : null,
    load(filter = selectedFilter) {
      ensureFilter(filter)
      setSelectedFilter(filter)
      if (filter === selectedFilter) {
        return taskQuery.refetch()
      }
      return queryClient.invalidateQueries({ queryKey: ['tasks', filter] })
    },
    add(title) {
      return createMutation.mutateAsync(title)
    },
    editTitle(taskId, title) {
      return updateMutation.mutateAsync({ taskId, payload: { title } })
    },
    markDone(taskId) {
      return updateMutation.mutateAsync({ taskId, payload: { is_done: true } })
    },
    markNotDone(taskId) {
      return updateMutation.mutateAsync({ taskId, payload: { is_done: false } })
    },
    deleteTask(taskId) {
      return deleteMutation.mutateAsync(taskId)
    },
    refresh() {
      return queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  }
}
