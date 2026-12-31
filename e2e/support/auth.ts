import { test as base, expect } from '@playwright/test'

type AuthFixtures = {
  asUser: (email: string, roles: string[]) => Promise<void>
}

export const test = base.extend<AuthFixtures>({
  asUser: async ({ context }, use) => {
    await use(async (email, roles) => {
      await context.setExtraHTTPHeaders({
        'X-Dev-User': `${email};${roles.join(',')}`,
      })
    })
  },
})

export { expect }
