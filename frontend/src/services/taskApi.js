// Exposes task API operations through same-origin /api/tasks routes.
import { apiRequest } from './apiClient'

const STATUS_VALUES = new Set(['all', 'open', 'done'])

function ensureStatus(status) {
  if (!STATUS_VALUES.has(status)) {
    throw new Error('Task status must be all, open, or done')
  }
}

function normalizeTitle(title) {
  const normalized = title.trim()
  if (!normalized) {
    throw new Error('Task title is required')
  }
  return normalized
}

export function taskStatus(task) {
  return task.is_done ? 'Done' : 'Open'
}

export function mapTask(task) {
  return {
    ...task,
    status: taskStatus(task),
  }
}

export function createTaskApi(fetcher) {
  if (typeof fetcher !== 'function') {
    throw new Error('Task API requires Auth Kit authFetch')
  }

  return {
    async listTasks(status = 'all', options = {}) {
      ensureStatus(status)
      const tasks = await apiRequest(`/api/tasks?status=${encodeURIComponent(status)}`, {
        fetcher,
        signal: options.signal,
      })
      return tasks.map(mapTask)
    },

    async createTask(title) {
      const task = await apiRequest('/api/tasks', {
        fetcher,
        method: 'POST',
        body: { title: normalizeTitle(title) },
      })
      return mapTask(task)
    },

    async updateTask(taskId, payload) {
      const task = await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
        fetcher,
        method: 'PATCH',
        body: payload,
      })
      return mapTask(task)
    },

    async deleteTask(taskId) {
      await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
        fetcher,
        method: 'DELETE',
      })
    },
  }
}
