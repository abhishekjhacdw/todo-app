// Verifies shared task edit and delete dialog behavior.
import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, jest, test } from '@jest/globals'
import { DeleteTaskDialog } from '../DeleteTaskDialog'
import { EditTaskDialog } from '../EditTaskDialog'

const TASK = {
  id: 27,
  title: 'Prepare operations handoff',
  status: 'Open',
}

test('AC-023 edits task title through the approved dialog wording', async () => {
  /**
   * feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies Edit task title dialog.
   */
  const user = userEvent.setup()
  const onSave = jest.fn().mockResolvedValue(undefined)
  render(
    React.createElement(EditTaskDialog, {
      busy: false,
      onClose: jest.fn(),
      onSave,
      task: TASK,
    }),
  )

  const dialog = screen.getByRole('dialog', { name: 'Edit task title' })
  const input = within(dialog).getByLabelText('Task title')
  expect(within(dialog).getByText('Edit task')).toBeInTheDocument()
  expect(within(dialog).getByText(
    'Keep task titles free of names, email addresses, and other personal data.',
  )).toBeInTheDocument()

  await user.clear(input)
  await user.type(input, 'Publish team calendar')
  await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

  expect(onSave).toHaveBeenCalledWith(27, 'Publish team calendar')
})

test('AC-023 blocks blank titles in the edit dialog', async () => {
  /**
   * feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies edit dialog validation.
   */
  const user = userEvent.setup()
  const onSave = jest.fn()
  render(
    React.createElement(EditTaskDialog, {
      busy: false,
      onClose: jest.fn(),
      onSave,
      task: TASK,
    }),
  )

  const dialog = screen.getByRole('dialog', { name: 'Edit task title' })
  await user.clear(within(dialog).getByLabelText('Task title'))
  await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

  expect(within(dialog).getByText('Task title is required.')).toBeInTheDocument()
  expect(onSave).not.toHaveBeenCalled()
})

test('AC-023 deletes through the approved confirmation dialog wording', async () => {
  /**
   * feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
   * task_id=TASK-005 ac_id=AC-023 verifies Delete this task? dialog.
   */
  const user = userEvent.setup()
  const onDelete = jest.fn()
  render(
    React.createElement(DeleteTaskDialog, {
      busy: false,
      onClose: jest.fn(),
      onDelete,
      task: TASK,
    }),
  )

  const dialog = screen.getByRole('dialog', { name: 'Delete this task?' })
  expect(within(dialog).getByText('Delete task', { selector: '.card-kicker' })).toBeInTheDocument()
  expect(within(dialog).getByText(/will be removed from the shared list/u)).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()

  await user.click(within(dialog).getByRole('button', { name: 'Delete task' }))

  expect(onDelete).toHaveBeenCalledWith(27)
})
