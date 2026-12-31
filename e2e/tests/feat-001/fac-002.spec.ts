import { test, expect } from '../../support/auth'
import { resetDatabaseForScenario, scenarioTitles } from '../../support/seed'
import { chooseRowAction, expectTaskVisible, roleUser } from '../../support/tasks'

test('Edit a task title and keep it after refresh', { tag: ['@FEAT-001', '@FAC-002'] }, async ({ page, asUser }) => {
  const [originalTitle, updatedTitle] = scenarioTitles('FAC-002')
  resetDatabaseForScenario('FAC-002', [originalTitle])

  await test.step('Given a signed-in user with the user role opens Office todo board', async () => {
    await asUser(roleUser.email, roleUser.roles)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Office todo board' })).toBeVisible()
  })

  await test.step(`Given the open facilities task ${originalTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, originalTitle)
  })

  await test.step(`When the user chooses Edit for ${originalTitle}`, async () => {
    await chooseRowAction(page, originalTitle, 'Edit')
  })

  await test.step('Then the user sees the Edit task title dialog', async () => {
    await expect(page.getByRole('dialog', { name: 'Edit task title' })).toBeVisible()
  })

  await test.step(`When the user changes Task title to ${updatedTitle}`, async () => {
    await page.getByRole('dialog', { name: 'Edit task title' }).getByLabel('Task title').fill(updatedTitle)
  })

  await test.step('And the user chooses Save changes', async () => {
    await page.getByRole('button', { name: 'Save changes' }).click()
  })

  await test.step(`Then ${updatedTitle} appears in the shared list`, async () => {
    await expectTaskVisible(page, updatedTitle)
  })

  await test.step('When the user refreshes the page', async () => {
    await page.reload()
  })

  await test.step(`Then ${updatedTitle} remains visible in the shared list`, async () => {
    await expectTaskVisible(page, updatedTitle)
  })
})
