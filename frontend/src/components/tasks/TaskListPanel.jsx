// Renders the filtered task list and shared list states.
import React from 'react'
import { TaskFilterTabs } from './TaskFilterTabs'
import { TaskRow } from './TaskRow'

const LIST_HEADINGS = {
  all: 'All tasks',
  open: 'Open tasks',
  done: 'Done tasks',
}

function listEmptyText(filter) {
  if (filter === 'open') {
    return 'No open tasks'
  }
  if (filter === 'done') {
    return 'No done tasks'
  }
  return 'No tasks'
}

export function TaskListPanel({
  allTasks,
  busy,
  error,
  filter,
  onDelete,
  onEdit,
  onFilterChange,
  onMarkDone,
  onMarkNotDone,
  tasks,
}) {
  return React.createElement(
    'section',
    { className: 'card-grid', 'aria-labelledby': 'list-title' },
    React.createElement(
      'div',
      { className: 'card elevated' },
      React.createElement(
        'div',
        null,
        React.createElement('p', { className: 'card-kicker' }, 'Filter tasks'),
        React.createElement(
          'h2',
          { className: 'card-title', id: 'list-title' },
          LIST_HEADINGS[filter],
        ),
      ),
      React.createElement(TaskFilterTabs, {
        allTasks,
        selectedFilter: filter,
        onSelect: onFilterChange,
      }),
      error
        ? React.createElement(
          'div',
          { className: 'card empty-state', role: 'alert' },
          React.createElement('p', { className: 'card-title' }, 'Error'),
          React.createElement('p', { className: 'card-body' }, error),
        )
        : null,
      !error && tasks.length === 0 && !busy
        ? React.createElement(
          'div',
          { className: 'card empty-state' },
          React.createElement('p', { className: 'card-title' }, listEmptyText(filter)),
          React.createElement(
            'p',
            { className: 'card-body' },
            'Use the task-title input to add a new open task.',
          ),
        )
        : null,
      !error && tasks.length > 0
        ? React.createElement(
          'ul',
          { className: 'task-list' },
          tasks.map((task) => React.createElement(TaskRow, {
            key: task.id,
            busy,
            task,
            onDelete,
            onEdit,
            onMarkDone,
            onMarkNotDone,
          })),
        )
        : null,
    ),
  )
}
