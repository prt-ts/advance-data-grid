import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

import { examples, isFluentSlug } from "../examples/registry"

const fluentExamples = examples.filter(({ slug }) => isFluentSlug(slug))
const pages = [
  "/fluent",
  ...fluentExamples.map(({ slug }) => `/fluent/examples/${slug}`),
]

for (const path of pages) {
  for (const theme of ["Light", "Dark", "High contrast"]) {
    test(`${path} (${theme}) loads no Tailwind and has no accessibility violations`, async ({
      page,
    }) => {
      const errors: string[] = []
      page.on("pageerror", (error) => errors.push(error.message))
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text())
      })
      // else axe can read a color halfway through its transition
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(path)
      await page.getByLabel("Theme").selectOption(theme)
      await expect(page.locator("[data-theme]")).toHaveAttribute(
        "data-theme",
        theme.toLowerCase().replace(" ", "-")
      )
      if (path !== "/fluent") {
        await expect(page.getByRole("gridcell").first()).toBeVisible()
      }

      await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
      const tailwind = await page.evaluate(() =>
        [...document.styleSheets].some((sheet) =>
          [...sheet.cssRules].some((rule) => rule.cssText.includes("--tw-"))
        )
      )
      expect(tailwind).toBe(false)
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
      expect(errors).toEqual([])
    })
  }
}

test("an example switches between the shadcn and Fluent versions", async ({
  page,
}) => {
  await page.goto("/examples/sorting")
  const versions = page.getByRole("navigation", { name: "Grid version" })

  await versions.getByRole("link", { name: "Fluent (preview)" }).click()
  await expect(page).toHaveURL("/fluent/examples/sorting")
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
  await expect(page.getByRole("gridcell").first()).toBeVisible()

  await versions.getByRole("link", { name: "shadcn" }).click()
  await expect(page).toHaveURL("/examples/sorting")
  await expect(page.getByRole("gridcell").first()).toBeVisible()
})

test("the chosen Fluent theme is kept between pages", async ({ page }) => {
  await page.goto("/fluent")
  await page.getByLabel("Theme").selectOption("High contrast")
  await page
    .getByRole("navigation", { name: "Examples" })
    .getByRole("link", { name: "Basic grid" })
    .click()
  await expect(page).toHaveURL("/fluent/examples/basic-grid")
  await page.reload()
  await expect(page.getByLabel("Theme")).toHaveValue("high-contrast")
})

test("Fluent example grids fill the space beside the sidebar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 })
  await page.goto("/fluent/examples/basic-grid")
  await expect(page.getByRole("gridcell").first()).toBeVisible()
  const grid = await page.getByRole("grid").boundingBox()
  expect(grid?.height).toBeGreaterThan(700)
  expect(grid?.width).toBeGreaterThan(1000)
})

test("server-rendered Fluent styles are sent once, in the head", async ({
  request,
}) => {
  for (const path of pages) {
    const html = await (await request.get(path)).text()
    const [head = "", body = ""] = html.split("</head>")
    expect(head).toContain("data-make-styles-rehydration")
    expect(body).not.toContain("<style data-make-styles-bucket")
  }
})
