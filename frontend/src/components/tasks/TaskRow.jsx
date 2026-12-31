// Renders a single shared task row and its row actions.
import React from 'react'
import { TaskStatusTag } from './TaskStatusTag'

export function TaskRow({
  busy,
  onDelete,
  onEdit,
  onMarkDone,
  onMarkNotDone,
  task,
}) {
  const isDone = task.status === 'Done'
  const toggleLabel = isDone ? 'Mark not done' : 'Mark done'
  const handleToggle = isDone ? onMarkNotDone : onMarkDone

  return React.createElement(
    'li',
    { className: 'task-item' },
    React.createElement(
      'div',
      { className: 'task-main' },
      React.createElement(TaskStatusTag, { status: task.status }),
      React.createElement(
        'div',
        { className: `task-title ${isDone ? 'done' : ''}`.trim() },
        task.title,
      ),
    ),
    React.createElement(
      'div',
      { className: 'task-actions' },
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'btn-secondary',
          disabled: busy,
          onClick: () => handleToggle(task.id),
        },
        toggleLabel,
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'btn-ghost',
          disabled: busy,
          onClick: () => onEdit(task),
        },
        'Edit',
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          className: 'btn-ghost danger',
          disabled: busy,
          onClick: () => onDelete(task),
        },
        'Delete',
      ),
    ),
  )
}
