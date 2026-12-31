// Renders the approved delete-task confirmation dialog.
import React, { useEffect, useRef } from 'react'

export function DeleteTaskDialog({ busy, onClose, onDelete, task }) {
  const confirmButtonRef = useRef(null)

  useEffect(() => {
    if (task) {
      confirmButtonRef.current?.focus()
    }
  }, [task])

  if (!task) {
    return null
  }

  return React.createElement(
    'div',
    { className: 'modal-backdrop' },
    React.createElement(
      'section',
      {
        className: 'dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'delete-dialog-title',
        'data-dialog': 'delete-task',
        tabIndex: -1,
      },
      React.createElement(
        'div',
        { className: 'dialog-header' },
        React.createElement(
          'div',
          null,
          React.createElement('p', { className: 'card-kicker' }, 'Delete task'),
          React.createElement(
            'h2',
            { className: 'card-title', id: 'delete-dialog-title' },
            'Delete this task?',
          ),
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'btn-icon',
            'aria-label': '\u00d7',
            disabled: busy,
            onClick: onClose,
          },
          '\u00d7',
        ),
      ),
      React.createElement(
        'p',
        { className: 'muted' },
        `\u201c${task.title}\u201d will be removed from the shared list. After refresh, the deleted task remains absent.`,
      ),
      React.createElement(
        'div',
        { className: 'dialog-actions' },
        React.createElement(
          'button',
          { type: 'button', className: 'btn-secondary', disabled: busy, onClick: onClose },
          'Cancel',
        ),
        React.createElement(
          'button',
          {
            type: 'button',
            className: 'btn-secondary danger',
            disabled: busy,
            ref: confirmButtonRef,
            onClick: () => onDelete(task.id),
          },
          'Delete task',
        ),
      ),
    ),
  )
}
