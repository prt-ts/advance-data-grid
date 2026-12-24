import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import { examples, hasFluentPage } from "../examples/registry"
import { gridReady } from "./grid-ready"

const pages = [
  "/fluent",
  ...examples
    .filter(({ slug }) => hasFluentPage(slug))
    .map(({ slug }) => `/fluent/examples/${slug}`),
]

// The server sends the page before it can react: a choice made too early is lost.
async function chooseTheme(page: Page, theme: string) {
  await expect(async () => {
    await page.getByLabel("Theme").selectOption(theme)
    await expect(page.locator("[data-theme]")).toHaveAttribute(
      "data-theme",
      theme.toLowerCase().replace(" ", "-"),
      { timeout: 500 }
    )
  }).toPass()
}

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
      await chooseTheme(page, theme)
      const grid = page.locator('[role="grid"], [role="treegrid"]').first()
      if (await grid.count()) {
        await gridReady(grid)
        await expect(grid.getByRole("columnheader").first()).toBeVisible()
      }

      await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
      const tailwind = await page.evaluate(() =>
        [...document.styleSheets].some((sheet) =>
          [...sheet.cssRules].some((rule) => rule.cssText.includes("--tw-"))
        )
      )
      expect(tailwind).toBe(false)
      const { violations } = await new AxeBuilder({ page })
        // Fluent's own focus markers: they pass focus on at once
        .exclude("[data-tabster-dummy]")
        .analyze()
      expect(violations).toEqual([])
      expect(errors).toEqual([])
    })
  }
}

test("an example switches between the shadcn and Fluent versions", async ({
  page,
}) => {
  await page.goto("/examples/sorting")
  const versions = page.getByRole("navigation", { name: "Grid version" })

  await versions.getByRole("link", { name: "Fluent" }).click()
  await expect(page).toHaveURL("/fluent/examples/sorting")
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
  await expect(page.getByRole("gridcell").first()).toBeVisible()

  await versions.getByRole("link", { name: "shadcn" }).click()
  await expect(page).toHaveURL("/examples/sorting")
  await expect(page.getByRole("gridcell").first()).toBeVisible()
})

test("the chosen Fluent theme is kept between pages", async ({ page }) => {
  await page.goto("/fluent")
  await chooseTheme(page, "High contrast")
  await page
    .getByRole("navigation", { name: "Examples" })
    .getByRole("link", { name: "Basic grid", exact: true })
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

test("every example but charts has a tab for each version of the Grid", async ({
  page,
}) => {
  await page.goto("/examples/charts")
  const versions = page.getByRole("navigation", { name: "Grid version" })
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Charts")
  await expect(versions).toHaveCount(0)

  for (const { slug } of examples.filter(({ slug }) => hasFluentPage(slug))) {
    const response = await page.request.get(`/examples/${slug}`)
    expect(await response.text()).toContain(`href="/fluent/examples/${slug}"`)
  }
})

test("the Fluent sidebar stays on the Fluent versions, also from the keyboard", async ({
  page,
}) => {
  await page.goto("/fluent/examples/sorting")
  await expect(page.getByRole("gridcell").first()).toBeVisible()
  const sidebar = page.getByRole("navigation", { name: "Examples" })
  await expect(
    sidebar.getByRole("link", { name: "Sorting", exact: true })
  ).toHaveAttribute("aria-current", "page")

  await sidebar.getByRole("button", { name: "Rows", exact: true }).focus()
  await page.keyboard.press("Enter")
  await sidebar.getByRole("link", { name: "Tree Data" }).focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL("/fluent/examples/tree-data")

  const filter = page.getByRole("searchbox", { name: "Filter examples" })
  await filter.fill("pinning")
  await filter.press("Enter")
  await expect(page).toHaveURL("/fluent/examples/column-pinning")
})

test("light and dark carry over between the two versions", async ({ page }) => {
  await page.goto("/fluent/examples/sorting")
  await chooseTheme(page, "Dark")
  await page.getByRole("link", { name: "shadcn", exact: true }).click()
  await expect(page).toHaveURL("/examples/sorting")
  await expect(page.locator("html")).toHaveClass(/dark/)
})

test("on a narrow screen the Fluent sidebar opens from the header button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 })
  await page.goto("/fluent/examples/sorting")
  const sidebar = page.getByRole("navigation", { name: "Examples" })
  await expect(sidebar).toHaveCount(0)

  await page.getByRole("button", { name: "Toggle Sidebar" }).click()
  await sidebar.getByRole("button", { name: "Rows", exact: true }).click()
  await sidebar.getByRole("link", { name: "Tree Data" }).click()
  await expect(page).toHaveURL("/fluent/examples/tree-data")
  await expect(sidebar).toHaveCount(0)
})

for (const base of ["/examples", "/fluent/examples"]) {
  test(`in a short window ${base} pages scroll instead of overlapping`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 })
    await page.goto(`${base}/server-paging`)
    const grid = page.getByRole("grid")
    await gridReady(grid)
    await expect(grid.getByRole("columnheader").first()).toBeVisible()
    const heading = await page
      .getByRole("heading", { name: "Data Source requests" })
      .boundingBox()
    const box = (await grid.boundingBox())!
    expect(heading!.y).toBeGreaterThanOrEqual(box.y + box.height)
  })
}

test("the page stays visible behind an open filter and an open Cell Editor", async ({
  page,
}) => {
  await page.goto("/fluent/examples/full-layout")
  const cell = page.getByRole("gridcell", { name: "English" }).first()
  await expect(cell).toBeVisible()
  const isCovered = () =>
    cell.evaluate((element) => {
      const { left, bottom } = element.getBoundingClientRect()
      return !element.contains(document.elementFromPoint(left + 8, bottom - 8))
    })

  const heading = page.getByRole("columnheader", { name: "Manager" })
  await expect(async () => {
    await heading.locator('[data-slot="data-grid-header-filter"]').click()
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1000 })
  }).toPass()
  expect(await isCovered()).toBe(false)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  await page.getByRole("gridcell", { name: "Ada Lovelace" }).first().dblclick()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect(await isCovered()).toBe(false)
})
