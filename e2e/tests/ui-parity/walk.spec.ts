import fs from 'node:fs'
import path from 'node:path'
import { test, expect } from '../../support/auth'
import { resetDatabaseForScenario } from '../../support/seed'

type ParityTarget = {
  kind: 'screens' | 'dialogs'
  name: string
  key: string
  route: string
  open: string
}

const targetsPath = process.env.BUILDIQ_PARITY_TARGETS
const outputDir = process.env.BUILDIQ_PARITY_DIR
const targets: ParityTarget[] = targetsPath
  ? JSON.parse(fs.readFileSync(targetsPath, 'utf8')) as ParityTarget[]
  : []

test.describe('UI parity walk', () => {
  test.skip(!targetsPath || !outputDir, 'BUILDIQ_PARITY_TARGETS and BUILDIQ_PARITY_DIR are required')

  test.use({ viewport: { width: 1440, height: 900 } })

  for (const target of targets) {
    test(`${target.kind}/${target.key}`, async ({ page }) => {
      resetDatabaseForScenario('FAC-005')

      await page.goto(target.route)
      await expect(page.getByRole('heading', { level: 1, name: 'Office todo board' })).toBeVisible()

      if (target.open) {
        await openTarget(page, target.open)
      }

      const targetDir = path.join(outputDir!, target.kind)
      fs.mkdirSync(targetDir, { recursive: true })

      if (target.kind === 'dialogs') {
        const dialog = page.getByRole('dialog', { name: target.name })
        await expect(dialog).toBeVisible()
        const dialogHtml = await dialog.evaluate((element) => element.outerHTML)
        fs.writeFileSync(path.join(targetDir, `${target.key}.html`), dialogHtml)
      } else {
        await expect(page.locator('[data-screen="shared-task-list"]')).toBeVisible()
        fs.writeFileSync(path.join(targetDir, `${target.key}.html`), await page.content())
      }

      await page.screenshot({ path: path.join(targetDir, `${target.key}.png`) })
    })
  }
})

async function openTarget(page: import('@playwright/test').Page, open: string) {
  const buttonMatch = open.match(/^button '(.+)'$/)
  if (buttonMatch) {
    await page.getByRole('button', { name: buttonMatch[1] }).first().click()
    return
  }
  throw new Error(`Unsupported parity open instruction: ${open}`)
}
