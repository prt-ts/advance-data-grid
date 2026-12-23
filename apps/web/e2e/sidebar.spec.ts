import { expect, test, type Page } from "@playwright/test"

import { examples, examplesByGroup } from "../examples/registry"

function sidebarLink(page: Page, name: string) {
  return page
    .getByRole("navigation", { name: "Examples" })
    .getByRole("link", { name, exact: true })
}

const sidebarGroup = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Examples" })
    .getByRole("button", { name, exact: true })

test("the sidebar moves between examples and marks the current one", async ({
  page,
}) => {
  await page.goto("/")

  await sidebarGroup(page, "Sorting and filtering").click()
  await sidebarLink(page, "Sorting").click()
  await expect(page).toHaveURL("/examples/sorting")
  await expect(
    page.getByRole("heading", { level: 1, name: "Sorting" })
  ).toBeVisible()
  await expect(sidebarLink(page, "Sorting")).toHaveAttribute(
    "aria-current",
    "page"
  )

  await sidebarGroup(page, "Rows").click()
  await sidebarLink(page, "Tree Data").click()
  await expect(page).toHaveURL("/examples/tree-data")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tree Data" })
  ).toBeVisible()
  await expect(sidebarLink(page, "Tree Data")).toHaveAttribute(
    "aria-current",
    "page"
  )
  await expect(sidebarLink(page, "Sorting")).not.toHaveAttribute("aria-current")
})

test("the sidebar lists every registered example", async ({ page }) => {
  await page.goto("/")
  for (const { group } of examplesByGroup()) {
    const button = sidebarGroup(page, group)
    if ((await button.getAttribute("aria-expanded")) !== "true") {
      await button.click()
    }
  }
  for (const example of examples) {
    await expect(sidebarLink(page, example.title)).toHaveAttribute(
      "href",
      `/examples/${example.slug}`
    )
  }
})

test("the filter narrows the sidebar and Enter opens the first match", async ({
  page,
}) => {
  await page.goto("/")
  const filter = page.getByRole("searchbox", { name: "Filter examples" })

  await filter.fill("pinning")
  await expect(sidebarLink(page, "Column pinning")).toBeVisible()
  await expect(sidebarLink(page, "Sorting")).toHaveCount(0)
  await filter.press("Enter")
  await expect(page).toHaveURL("/examples/column-pinning")

  await filter.fill("no such example")
  await expect(
    page.getByRole("navigation", { name: "Examples" }).getByRole("link")
  ).toHaveCount(0)
  await expect(page.getByText("No examples match")).toBeVisible()
})

test("only the current example's group starts open", async ({ page }) => {
  await page.goto("/examples/fill-handle")
  await expect(sidebarLink(page, "Fill Handle")).toBeVisible()
  await expect(
    page
      .getByRole("navigation", { name: "Examples" })
      .locator('button[aria-expanded="true"]')
  ).toHaveCount(1)

  // a link elsewhere on the page opens its group and leaves the others alone
  await page.getByRole("searchbox", { name: "Filter examples" }).fill("tree")
  await sidebarLink(page, "Tree Data").click()
  await page.getByRole("searchbox", { name: "Filter examples" }).clear()
  await expect(sidebarLink(page, "Tree Data")).toBeVisible()
  await expect(sidebarLink(page, "Fill Handle")).toBeVisible()
})

test("a sidebar group collapses and expands from the keyboard", async ({
  page,
}) => {
  await page.goto("/")
  const group = sidebarGroup(page, "Columns")

  await group.focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")
  await expect(group).toHaveAttribute("aria-expanded", "false")
  await expect(sidebarLink(page, "Column pinning")).toHaveCount(0)

  await page.keyboard.press("Enter")
  await expect(group).toHaveAttribute("aria-expanded", "true")
  await sidebarLink(page, "Column pinning").focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL("/examples/column-pinning")
})

test("example grids fill the space beside the sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 })
  await page.goto("/examples/basic-grid")
  const grid = await page.getByRole("grid").boundingBox()
  expect(grid?.height).toBeGreaterThan(700)
  expect(grid?.width).toBeGreaterThan(1000)
})

test("on a narrow screen the sidebar opens from the header button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 })
  await page.goto("/examples/sorting")
  await expect(sidebarLink(page, "Tree Data")).toHaveCount(0)

  await page.getByRole("button", { name: "Toggle Sidebar" }).click()
  await sidebarGroup(page, "Rows").click()
  await sidebarLink(page, "Tree Data").click()
  await expect(page).toHaveURL("/examples/tree-data")
  await expect(sidebarLink(page, "Tree Data")).toHaveCount(0)
})
