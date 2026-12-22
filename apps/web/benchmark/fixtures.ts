import { test as base } from "@playwright/test"

// BENCHMARK_CPU_THROTTLE=3 slows the CPU like a CI runner, for setting limits locally.
export const test = base.extend({
  page: async ({ page }, provide) => {
    const rate = Number(process.env.BENCHMARK_CPU_THROTTLE ?? 1)
    if (rate > 1) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send("Emulation.setCPUThrottlingRate", { rate })
    }
    await provide(page)
  },
})

export { expect } from "@playwright/test"
