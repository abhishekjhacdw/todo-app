import { test, expect } from '../../support/auth'
import { resetDatabaseForScenario, scenarioTitles } from '../../support/seed'
import { expectTaskHidden, expectTaskVisible, roleUser } from '../../support/tasks'

test('Filter tasks by all, open, and done status', { tag: ['@FEAT-001', '@FAC-005'] }, async ({ page, asUser }) => {
  const [
    firstOpenTitle,
    secondOpenTitle,
    firstDoneTitle,
    secondDoneTitle,
  ] = scenarioTitles('FAC-005')
  resetDatabaseForScenario('FAC-005')

  await test.step('Given a signed-in user with the user role opens Office todo board', async () => {
    await asUser(roleUser.email, roleUser.roles)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Office todo board' })).toBeVisible()
  })

  await test.step(`Given the open facilities task ${firstOpenTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, firstOpenTitle)
  })

  await test.step(`And the open facilities task ${secondOpenTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, secondOpenTitle)
  })

  await test.step(`And the done supply task ${firstDoneTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, firstDoneTitle)
  })

  await test.step(`And the done supply task ${secondDoneTitle} is in the shared list`, async () => {
    await expectTaskVisible(page, secondDoneTitle)
  })

  await test.step('When the user switches to All tasks', async () => {
    await page.getByRole('button', { name: 'All tasks' }).click()
  })

  await test.step(`Then ${firstOpenTitle} and ${secondOpenTitle} are visible`, async () => {
    await expectTaskVisible(page, firstOpenTitle)
    await expectTaskVisible(page, secondOpenTitle)
  })

  await test.step(`And ${firstDoneTitle} and ${secondDoneTitle} are visible`, async () => {
    await expectTaskVisible(page, firstDoneTitle)
    await expectTaskVisible(page, secondDoneTitle)
  })

  await test.step('When the user switches to Open tasks', async () => {
    await page.getByRole('button', { name: 'Open tasks' }).click()
  })

  await test.step(`Then ${firstOpenTitle} and ${secondOpenTitle} are visible`, async () => {
    await expectTaskVisible(page, firstOpenTitle)
    await expectTaskVisible(page, secondOpenTitle)
  })

  await test.step(`And ${firstDoneTitle} and ${secondDoneTitle} are hidden`, async () => {
    await expectTaskHidden(page, firstDoneTitle)
    await expectTaskHidden(page, secondDoneTitle)
  })

  await test.step('When the user switches to Done tasks', async () => {
    await page.getByRole('button', { name: 'Done tasks' }).click()
  })

  await test.step(`Then ${firstDoneTitle} and ${secondDoneTitle} are visible`, async () => {
    await expectTaskVisible(page, firstDoneTitle)
    await expectTaskVisible(page, secondDoneTitle)
  })

  await test.step(`And ${firstOpenTitle} and ${secondOpenTitle} are hidden`, async () => {
    await expectTaskHidden(page, firstOpenTitle)
    await expectTaskHidden(page, secondOpenTitle)
  })
})
