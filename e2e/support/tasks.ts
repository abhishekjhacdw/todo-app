import type { Locator, Page } from '@playwright/test'
import { expect } from './auth'

export const roleUser = {
  email: 'office.user@example.test',
  roles: ['user'],
}

export function taskRow(page: Page, title: string): Locator {
  return page.getByRole('listitem').filter({ hasText: title })
}

export async function expectTaskStatus(page: Page, title: string, status: 'Open' | 'Done') {
  const row = taskRow(page, title)
  await expect(row).toBeVisible()
  await expect(row.getByText(status, { exact: true })).toBeVisible()
}

export async function expectTaskVisible(page: Page, title: string) {
  await expect(taskRow(page, title)).toBeVisible()
}

export async function expectTaskHidden(page: Page, title: string) {
  await expect(taskRow(page, title)).toHaveCount(0)
}

export async function chooseRowAction(page: Page, title: string, action: string) {
  await taskRow(page, title).getByRole('button', { name: action }).click()
}
