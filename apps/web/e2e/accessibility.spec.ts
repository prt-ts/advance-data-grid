import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

import { examples } from "../examples/registry"

const pages = [
  { title: "Example index", path: "/" },
  ...examples.map((example) => ({
    title: example.title,
    path: `/examples/${example.slug}`,
  })),
]

for (const { title, path } of pages) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${title} (${colorScheme}) has no accessibility violations`, async ({
      page,
    }) => {
      // rows fade in, and a color read halfway has too little contrast
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" })
      const response = await page.goto(path)
      expect(response?.ok()).toBe(true)
      // the server renders grids without rows or cells; check once the client has laid them out
      const grid = page.locator('[role="grid"], [role="treegrid"]').first()
      if (await grid.count()) {
        await expect(
          grid.locator('[role="columnheader"]').first()
        ).toBeVisible()
      }

      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })
  }
}

test("the example index links to every example", async ({ page }) => {
  await page.goto("/")
  for (const example of examples) {
    await page
      .getByRole("main")
      .getByRole("link", { name: example.title, exact: true })
      .click()
    await expect(page).toHaveURL(`/examples/${example.slug}`)
    await expect(
      page.getByRole("heading", { level: 1, name: example.title })
    ).toBeVisible()
    await page.goBack()
  }
})
