import { test, expect } from '../../support/auth'
import { resetDatabaseForScenario, scenarioTitles } from '../../support/seed'
import { expectTaskStatus, expectTaskVisible, roleUser } from '../../support/tasks'

test('Add an open shared task from an empty title field', { tag: ['@FEAT-001', '@FAC-001'] }, async ({ page, asUser }) => {
  const [newTaskTitle] = scenarioTitles('FAC-001')
  resetDatabaseForScenario('FAC-001', [])

  await test.step('Given a signed-in user with the user role opens Office todo board', async () => {
    await asUser(roleUser.email, roleUser.roles)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Office todo board' })).toBeVisible()
  })

  await test.step('Given the user sees Create a shared task', async () => {
    await expect(page.getByRole('heading', { name: 'Create a shared task' })).toBeVisible()
  })

  await test.step('And the Task title field is empty and shows the hint <task title>', async () => {
    const titleField = page.getByLabel('Task title')
    await expect(titleField).toHaveValue('')
    await expect(titleField).toHaveAttribute('placeholder', '<task title>')
  })

  await test.step(`When the user enters ${newTaskTitle}`, async () => {
    await page.getByLabel('Task title').fill(newTaskTitle)
  })

  await test.step('And the user chooses Add task', async () => {
    await page.getByRole('button', { name: 'Add task' }).click()
  })

  await test.step(`Then ${newTaskTitle} appears in the shared list`, async () => {
    await expectTaskVisible(page, newTaskTitle)
  })

  await test.step(`And ${newTaskTitle} is shown as Open`, async () => {
    await expectTaskStatus(page, newTaskTitle, 'Open')
  })
})
