import type { Page } from "@playwright/test"

import { expect } from "./fixtures"
import { median } from "./report"

export const operations = ["Sort", "Filter", "Group"] as const
export type Operation = (typeof operations)[number]

const expectedRows: Record<Operation, string> = {
  Sort: "100,000",
  // "Item 0" to "Item 99999": 100,000 - 9^5 names contain a 7.
  Filter: "40,951",
  Group: "20",
}

const runs = 5

export interface Timing {
  ms: number
  blockedMs: number
}

async function readTiming(page: Page, name: string, rows: string) {
  const cells = page
    .getByRole("row", { name: new RegExp(`^${name} `) })
    .getByRole("cell")
  await expect(cells.nth(1)).toHaveText(rows)
  return {
    ms: Number(await cells.nth(2).textContent()),
    blockedMs: Number(await cells.nth(3).textContent()),
  }
}

// Load once, then each operation from a reset state: first run and median of the rest.
export async function measureRowModels(page: Page, path: string) {
  await page.goto(path)
  await expect(page.getByRole("status")).toHaveText("100,000 rows ready", {
    timeout: 60_000,
  })
  const load = await readTiming(page, "Load", "100,000")

  const results = {} as Record<Operation, { first: Timing; median: Timing }>
  for (const name of operations) {
    const timings: Timing[] = []
    for (let run = 0; run <= runs; run++) {
      await page.getByRole("button", { name }).click()
      timings.push(await readTiming(page, name, expectedRows[name]))
      await page.getByRole("button", { name: "Reset" }).click()
    }
    const [first, ...rest] = timings
    results[name] = {
      first: first!,
      median: {
        ms: median(rest.map((timing) => timing.ms)),
        blockedMs: median(rest.map((timing) => timing.blockedMs)),
      },
    }
  }
  return { load, ...results }
}
