// Renders the create form for shared office tasks.
import React, { useState } from 'react'

export function TaskCreatePanel({ busy, onAddTask }) {
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedTitle = title.trim()

    if (!trimmedTitle) {
      setError('Task title is required.')
      return
    }

    setError('')
    await onAddTask(trimmedTitle)
    setTitle('')
  }

  return React.createElement(
    'section',
    { className: 'card elevated', 'aria-labelledby': 'add-task-title' },
    React.createElement(
      'div',
      null,
      React.createElement('p', { className: 'card-kicker' }, 'Add task'),
      React.createElement(
        'h2',
        { className: 'card-title', id: 'add-task-title' },
        'Create a shared task',
      ),
    ),
    React.createElement(
      'form',
      { className: 'add-form', noValidate: true, onSubmit: handleSubmit },
      React.createElement(
        'div',
        { className: 'form-row' },
        React.createElement(
          'div',
          { className: 'field' },
          React.createElement('label', { htmlFor: 'taskTitle' }, 'Task title'),
          React.createElement('input', {
            id: 'taskTitle',
            name: 'taskTitle',
            type: 'text',
            required: true,
            placeholder: '<task title>',
            'aria-describedby': 'taskTitleHint taskTitleError',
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
            { className: 'field-hint', id: 'taskTitleHint' },
            'Enter only the task title. Do not include names, email addresses, or other personal data.',
          ),
          React.createElement(
            'div',
            { className: 'field-error', id: 'taskTitleError' },
            error,
          ),
        ),
        React.createElement(
          'button',
          { className: 'btn-primary', disabled: busy, type: 'submit' },
          'Add task',
        ),
      ),
    ),
  )
}
