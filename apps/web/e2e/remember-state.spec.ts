import { expect, test, type Page } from "@playwright/test"

import { gridReady } from "./grid-ready"

const searchBox = (page: Page) =>
  page.locator('[data-slot="data-grid-quick-search"] input')
const cell = (page: Page, name: string) =>
  page.getByRole("gridcell", { name, exact: true })

for (const base of ["", "/fluent"]) {
  test(`${base || "/shadcn"}: the Grid is as it was after an edit, and fresh after any other visit`, async ({
    page,
  }) => {
    await page.goto(`${base}/examples/remember-state`)
    await gridReady(page.getByRole("grid").first())
    await searchBox(page).fill("lamp")
    await expect(cell(page, "row-1")).toBeHidden()
    await page.getByRole("grid").hover()
    await page.mouse.wheel(0, 3000)
    await expect(cell(page, "row-680")).toBeInViewport()
    await page.getByRole("button", { name: "Edit order row-680" }).click()
    await page.getByRole("button", { name: "Save and go back" }).click()
    await expect(cell(page, "row-680")).toBeInViewport()
    await expect(searchBox(page)).toHaveValue("lamp")

    await page.getByRole("button", { name: "Go to another page" }).click()
    await page.getByRole("button", { name: "Open the orders" }).click()
    await expect(cell(page, "row-1")).toBeInViewport()
    await expect(searchBox(page)).toHaveValue("")
  })

  test(`${base || "/shadcn"}: the full layout keeps its search and page over a page load`, async ({
    page,
  }) => {
    await page.goto(`${base}/examples/full-layout`)
    await gridReady(page.getByRole("grid").first())
    await searchBox(page).fill("ana")
    const pages = page.getByRole("navigation", { name: "Pagination" })
    await expect(pages).toContainText("1–50 of 328")
    await pages.getByRole("button", { name: "Next page" }).click()
    await expect(pages).toContainText("51–100 of 328")
    await page.reload()
    await expect(searchBox(page)).toHaveValue("ana")
    await expect(pages).toContainText("51–100 of 328")
  })
}

test("a tab opened from the page doesn't take its state", async ({ page }) => {
  await page.goto("/examples/full-layout")
  await gridReady(page.getByRole("grid").first())
  await searchBox(page).fill("ana")
  const pages = page.getByRole("navigation", { name: "Pagination" })
  await expect(pages).toContainText("1–50 of 328")
  // long enough for the state to be stored
  await page.waitForTimeout(800)
  const opened = page.waitForEvent("popup")
  await page.evaluate(() => void window.open("/examples/full-layout"))
  const other = await opened
  await gridReady(other.getByRole("grid").first())
  await expect(
    other.getByRole("navigation", { name: "Pagination" })
  ).toContainText("1–50 of 1,000")
  await expect(searchBox(other)).toHaveValue("")
  await page.reload()
  await expect(searchBox(page)).toHaveValue("ana")
})
