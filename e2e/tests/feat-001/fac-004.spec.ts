import { test, expect } from '../../support/auth'
import { resetDatabaseForScenario, scenarioTitles } from '../../support/seed'
import { chooseRowAction, expectTaskHidden, expectTaskVisible, roleUser } from '../../support/tasks'

test('Delete a task and keep it absent after refresh', { tag: ['@FEAT-001', '@FAC-004'] }, async ({ page, asUser }) => {
  const [taskTitle] = scenarioTitles('FAC-004')
  resetDatabaseForScenario('FAC-004')

  await test.step('Given a signed-in user with the user role opens Office todo board', async () => {
    await asUser(roleUser.email, roleUser.roles)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Office todo board' })).toBeVisible()
  })

  await test.step(`Given the open facilities task ${taskTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, taskTitle)
  })

  await test.step(`When the user chooses Delete for ${taskTitle}`, async () => {
    await chooseRowAction(page, taskTitle, 'Delete')
  })

  await test.step('Then the user sees the Delete this task? dialog', async () => {
    await expect(page.getByRole('dialog', { name: 'Delete this task?' })).toBeVisible()
  })

  await test.step('When the user chooses Delete task', async () => {
    await page.getByRole('button', { name: 'Delete task' }).click()
  })

  await test.step(`Then ${taskTitle} is absent from the shared list`, async () => {
    await expectTaskHidden(page, taskTitle)
  })

  await test.step('When the user refreshes the page', async () => {
    await page.reload()
  })

  await test.step(`Then ${taskTitle} remains absent from the shared list`, async () => {
    await expectTaskHidden(page, taskTitle)
  })
})
