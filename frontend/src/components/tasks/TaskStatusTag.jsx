// Renders the status label used in task rows.
import React from 'react'

export function TaskStatusTag({ status }) {
  const isDone = status === 'Done'

  return React.createElement(
    'span',
    { className: `tag ${isDone ? 'tag-success' : 'tag-info'}` },
    status,
  )
}
