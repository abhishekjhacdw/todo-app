// Renders the approved edit-task-title dialog.
import React, { useEffect, useRef, useState } from 'react'

export function EditTaskDialog({ busy, onClose, onSave, task }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    setTitle(task?.title ?? '')
    setError('')
  }, [task])

  useEffect(() => {
    if (task) {
      inputRef.current?.focus()
    }
  }, [task])

  if (!task) {
    return null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      setError('Task title is required.')
      return
    }

    setError('')
    await onSave(task.id, trimmedTitle)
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
        'aria-labelledby': 'edit-dialog-title',
        'data-dialog': 'edit-task',
        tabIndex: -1,
      },
      React.createElement(
        'div',
        { className: 'dialog-header' },
        React.createElement(
          'div',
          null,
          React.createElement('p', { className: 'card-kicker' }, 'Edit task'),
          React.createElement(
            'h2',
            { className: 'card-title', id: 'edit-dialog-title' },
            'Edit task title',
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
        'form',
        { className: 'add-form', noValidate: true, onSubmit: handleSubmit },
        React.createElement(
          'div',
          { className: 'field' },
          React.createElement('label', { htmlFor: 'editTaskTitle' }, 'Task title'),
          React.createElement('input', {
            id: 'editTaskTitle',
            name: 'editTaskTitle',
            ref: inputRef,
            type: 'text',
            required: true,
            'aria-describedby': 'editTaskHint editTaskError',
            'aria-invalid': error ? 'true' : 'false',
            autoComplete: 'off',
            value: title,
            onChange: (event) => {
              setTitle(event.target.value)
              if (error) {
                setError('')
              }
            },
          }),
          React.createElement(
            'div',
            { className: 'field-hint', id: 'editTaskHint' },
            'Keep task titles free of names, email addresses, and other personal data.',
          ),
          React.createElement(
            'div',
            { className: 'field-error', id: 'editTaskError' },
            error,
          ),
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
            { type: 'submit', className: 'btn-primary', disabled: busy },
            'Save changes',
          ),
        ),
      ),
    ),
  )
}
