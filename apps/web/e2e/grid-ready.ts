import type { Locator } from "@playwright/test"

/** Waits until React runs the Grid: the server's page already has its headers. */
export async function gridReady(grid: Locator) {
  await grid.evaluate(async (element) => {
    const frame = () => new Promise(requestAnimationFrame)
    while (!Object.keys(element).some((key) => key.startsWith("__reactProps")))
      await frame()
    // the rows take the skeleton's place right after
    await frame()
    await frame()
  })
}
