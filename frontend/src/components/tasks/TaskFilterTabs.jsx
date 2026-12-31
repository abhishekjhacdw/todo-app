// Renders the task status filter tabs.
import React from 'react'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'done', label: 'Done' },
]

function countTasks(tasks, filter) {
  if (filter === 'open') {
    return tasks.filter((task) => task.status === 'Open').length
  }
  if (filter === 'done') {
    return tasks.filter((task) => task.status === 'Done').length
  }
  return tasks.length
}

export function TaskFilterTabs({ allTasks, onSelect, selectedFilter }) {
  return React.createElement(
    'div',
    { className: 'tabs', role: 'tablist', 'aria-label': 'Task status filters' },
    FILTERS.map((filter) => React.createElement(
      'button',
      {
        key: filter.key,
        type: 'button',
        className: 'tab',
        role: 'tab',
        'aria-selected': selectedFilter === filter.key,
        onClick: () => onSelect(filter.key),
      },
      filter.label,
      React.createElement('span', { className: 'sr-only' }, ' tasks'),
      React.createElement('span', { 'aria-hidden': 'true' }, countTasks(allTasks, filter.key)),
    )),
  )
}
