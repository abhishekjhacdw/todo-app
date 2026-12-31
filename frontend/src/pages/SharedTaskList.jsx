// Builds the shared office task-list screens.
import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { DeleteTaskDialog } from '../components/tasks/DeleteTaskDialog'
import { EditTaskDialog } from '../components/tasks/EditTaskDialog'
import { TaskCreatePanel } from '../components/tasks/TaskCreatePanel'
import { TaskListPanel } from '../components/tasks/TaskListPanel'
import { useTaskStore } from '../store/taskStore'

const VALID_FILTERS = new Set(['all', 'open', 'done'])

function filterFromUrl() {
  const filter = new URLSearchParams(window.location.search).get('filter') ?? 'all'
  return VALID_FILTERS.has(filter) ? filter : 'all'
}

function setFilterUrl(filter) {
  const nextUrl = filter === 'all' ? '/' : `/?filter=${filter}`
  window.history.pushState({}, '', nextUrl)
  window.dispatchEvent(new Event('popstate'))
}

function visibleTasks(tasks, filter) {
  if (filter === 'open') {
    return tasks.filter((task) => task.status === 'Open')
  }
  if (filter === 'done') {
    return tasks.filter((task) => task.status === 'Done')
  }
  return tasks
}

export function SharedTaskList() {
  const { authFetch, signOut } = useAuth()
  const taskStore = useTaskStore(authFetch)
  const [filter, setFilter] = useState(filterFromUrl)
  const [editingTask, setEditingTask] = useState(null)
  const [deletingTask, setDeletingTask] = useState(null)

  useEffect(() => {
    const handleRouteChange = () => setFilter(filterFromUrl())
    window.addEventListener('popstate', handleRouteChange)
    return () => window.removeEventListener('popstate', handleRouteChange)
  }, [])

  useEffect(() => {
    void taskStore.load(filter)
    // The store object exposes React Query state and changes across renders.
    // Loading is intentionally driven only by URL filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  const allTasks = taskStore.tasks
  const tasks = useMemo(() => visibleTasks(allTasks, filter), [allTasks, filter])
  const openCount = allTasks.filter((task) => task.status === 'Open').length
  const doneCount = allTasks.filter((task) => task.status === 'Done').length

  function handleFilterChange(nextFilter) {
    setFilterUrl(nextFilter)
  }

  async function handleAddTask(title) {
    await taskStore.add(title)
  }

  function handleEdit(task) {
    setEditingTask(task)
  }

  function handleDelete(task) {
    setDeletingTask(task)
  }

  async function handleSaveTitle(taskId, title) {
    await taskStore.editTitle(taskId, title)
    setEditingTask(null)
  }

  async function handleConfirmDelete(taskId) {
    await taskStore.deleteTask(taskId)
    setDeletingTask(null)
  }

  return React.createElement(
    'div',
    { className: 'app-shell' },
    React.createElement(
      'header',
      { className: 'topbar' },
      React.createElement(
        'div',
        { className: 'brand' },
        React.createElement('span', { className: 'brand-mark', 'aria-hidden': 'true' }, 'OT'),
        React.createElement(
          'div',
          { className: 'brand-text' },
          React.createElement('span', { className: 'brand-title' }, 'Office todo board'),
          React.createElement('span', { className: 'brand-subtitle' }, 'Shared office team page'),
        ),
      ),
      React.createElement(
        'button',
        { type: 'button', className: 'btn-secondary', onClick: () => void signOut() },
        'Sign out',
      ),
    ),
    React.createElement(
      'div',
      { className: 'layout' },
      React.createElement(
        'aside',
        { className: 'sidebar', 'aria-label': 'Task filters' },
        React.createElement(
          'nav',
          { className: 'side-nav', 'aria-label': 'Task list views' },
          ['all', 'open', 'done'].map((navFilter) => React.createElement(
            'button',
            {
              key: navFilter,
              type: 'button',
              className: 'nav-link',
              'aria-current': filter === navFilter ? 'page' : undefined,
              onClick: () => handleFilterChange(navFilter),
            },
            navFilter === 'all' ? 'All tasks' : `${navFilter[0].toUpperCase()}${navFilter.slice(1)} tasks`,
          )),
        ),
      ),
      React.createElement(
        'main',
        null,
        React.createElement(
          'section',
          { className: 'screen', 'data-screen': 'shared-task-list', 'aria-labelledby': 'page-title' },
          React.createElement(
            'div',
            { className: 'hero' },
            React.createElement(
              'div',
              { className: 'hero-row' },
              React.createElement(
                'div',
                { className: 'hero-copy' },
                React.createElement('p', { className: 'card-kicker' }, 'Office team page'),
                React.createElement('h1', { id: 'page-title' }, 'Office todo board'),
                React.createElement(
                  'p',
                  { className: 'muted' },
                  'Add, edit, complete, reopen, delete, and filter shared office tasks.',
                ),
              ),
              React.createElement(
                'span',
                { className: 'tag tag-warning' },
                'Do not enter personal data in task titles',
              ),
            ),
          ),
          React.createElement(TaskCreatePanel, {
            busy: taskStore.loading,
            onAddTask: handleAddTask,
          }),
          React.createElement(
            'section',
            { className: 'summary-row', 'aria-label': 'Task summary' },
            React.createElement(
              'div',
              { className: 'card stat' },
              React.createElement('span', { className: 'card-kicker' }, 'All tasks'),
              React.createElement('span', { className: 'stat-value' }, allTasks.length),
            ),
            React.createElement(
              'div',
              { className: 'card stat' },
              React.createElement('span', { className: 'card-kicker' }, 'Open'),
              React.createElement('span', { className: 'stat-value' }, openCount),
            ),
            React.createElement(
              'div',
              { className: 'card stat' },
              React.createElement('span', { className: 'card-kicker' }, 'Done'),
              React.createElement('span', { className: 'stat-value' }, doneCount),
            ),
          ),
          React.createElement(TaskListPanel, {
            allTasks,
            busy: taskStore.loading,
            error: taskStore.error,
            filter,
            tasks,
            onDelete: handleDelete,
            onEdit: handleEdit,
            onFilterChange: handleFilterChange,
            onMarkDone: taskStore.markDone,
            onMarkNotDone: taskStore.markNotDone,
          }),
          React.createElement(EditTaskDialog, {
            busy: taskStore.loading,
            task: editingTask,
            onClose: () => setEditingTask(null),
            onSave: handleSaveTitle,
          }),
          React.createElement(DeleteTaskDialog, {
            busy: taskStore.loading,
            task: deletingTask,
            onClose: () => setDeletingTask(null),
            onDelete: handleConfirmDelete,
          }),
        ),
      ),
    ),
  )
}
