import { test, expect } from '../../support/auth'
import { resetDatabaseForScenario, scenarioTitles } from '../../support/seed'
import { chooseRowAction, expectTaskStatus, expectTaskVisible, roleUser } from '../../support/tasks'

test('Change open and done task statuses and keep the saved status after refresh', { tag: ['@FEAT-001', '@FAC-003'] }, async ({ page, asUser }) => {
  const [openTaskTitle, doneTaskTitle] = scenarioTitles('FAC-003')
  resetDatabaseForScenario('FAC-003')

  await test.step('Given a signed-in user with the user role opens Office todo board', async () => {
    await asUser(roleUser.email, roleUser.roles)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Office todo board' })).toBeVisible()
  })

  await test.step(`Given the open facilities task ${openTaskTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, openTaskTitle)
    await expectTaskStatus(page, openTaskTitle, 'Open')
  })

  await test.step(`And the done supply task ${doneTaskTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, doneTaskTitle)
    await expectTaskStatus(page, doneTaskTitle, 'Done')
  })

  await test.step(`When the user chooses Mark done for ${openTaskTitle}`, async () => {
    await chooseRowAction(page, openTaskTitle, 'Mark done')
  })

  await test.step(`Then ${openTaskTitle} is shown as Done`, async () => {
    await expectTaskStatus(page, openTaskTitle, 'Done')
  })

  await test.step(`When the user chooses Mark not done for ${doneTaskTitle}`, async () => {
    await chooseRowAction(page, doneTaskTitle, 'Mark not done')
  })

  await test.step(`Then ${doneTaskTitle} is shown as Open`, async () => {
    await expectTaskStatus(page, doneTaskTitle, 'Open')
  })

  await test.step('When the user refreshes the page', async () => {
    await page.reload()
  })

  await test.step(`Then ${openTaskTitle} remains shown as Done`, async () => {
    await expectTaskStatus(page, openTaskTitle, 'Done')
  })

  await test.step(`And ${doneTaskTitle} remains shown as Open`, async () => {
    await expectTaskStatus(page, doneTaskTitle, 'Open')
  })
})
