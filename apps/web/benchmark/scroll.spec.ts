import { expect, test } from "./fixtures"

import { limits } from "./limits"
import { percentile, report } from "./report"

for (const { name, path } of [
  { name: "shadcn Grid", path: "/examples/virtual-scrolling" },
  { name: "Fluent Grid", path: "/fluent/examples/virtual-scrolling" },
])
  test(`scrolling 100,000 rows × 100 columns keeps frames short in the ${name}`, async ({
    page,
  }) => {
    await page.goto(path)
    const grid = page.getByRole("grid", { name: "100,000 rows by 100 columns" })
    await expect(
      grid.getByRole("gridcell", { name: "R1 C1", exact: true })
    ).toBeVisible()

    // Work per frame = scroll handling (the grid re-renders inside it) + style and layout.
    const { work, intervals } = await grid.evaluate(
      (element, frameCount) =>
        new Promise<{ work: number[]; intervals: number[] }>((resolve) => {
          const work: number[] = []
          const intervals: number[] = []
          let scrollStart = 0
          let scrollMs = 0
          const onScrollStart = (event: Event) => {
            if (event.target === element) scrollStart = performance.now()
          }
          const onScrollEnd = () => {
            scrollMs += performance.now() - scrollStart
          }
          document.addEventListener("scroll", onScrollStart, true)
          element.addEventListener("scroll", onScrollEnd)
          let last = 0
          let frame = 0
          const step = (now: number) => {
            const start = performance.now()
            void element.getBoundingClientRect()
            void (element.lastElementChild as HTMLElement | null)?.offsetHeight
            if (frame > 0) {
              work.push(scrollMs + performance.now() - start)
              intervals.push(now - last)
            }
            scrollMs = 0
            last = now
            if (frame++ === frameCount) {
              document.removeEventListener("scroll", onScrollStart, true)
              element.removeEventListener("scroll", onScrollEnd)
              return resolve({ work, intervals })
            }
            element.scrollTop += 360
            if (frame % 2) element.scrollLeft += 240
            requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }),
      300
    )

    const p95FrameWorkMs = percentile(work, 0.95)
    const worstFrameMs = Math.max(...intervals)
    await report(`Scroll 100k × 100, ${name}`, [
      ["p95 frame work", p95FrameWorkMs, limits.scroll.p95FrameWorkMs],
      ["worst frame", worstFrameMs, limits.scroll.worstFrameMs],
    ])

    await expect(
      grid.getByRole("gridcell", { name: "R1 C1", exact: true })
    ).toHaveCount(0)
    expect(p95FrameWorkMs).toBeLessThanOrEqual(limits.scroll.p95FrameWorkMs)
    expect(worstFrameMs).toBeLessThanOrEqual(limits.scroll.worstFrameMs)
  })
