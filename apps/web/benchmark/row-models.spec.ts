import { expect, test } from "./fixtures"
import { limits } from "./limits"
import { report } from "./report"
import { measureRowModels, operations } from "./row-models"

test("loading, sorting, filtering and grouping 100,000 rows × 100 columns stay fast", async ({
  page,
}) => {
  const results = await measureRowModels(page, "/benchmark/row-models")

  const measurements: [string, number, number][] = [
    ["load", results.load.ms, limits.rowModels.load],
  ]
  for (const name of operations) {
    const key = name.toLowerCase() as Lowercase<typeof name>
    measurements.push(
      [`${key} (first)`, results[name].first.ms, limits.rowModels[key].first],
      [`${key} (median)`, results[name].median.ms, limits.rowModels[key].median]
    )
  }
  await report("Row models 100k × 100", measurements)

  for (const [name, ms, limit] of measurements)
    expect(ms, name).toBeLessThanOrEqual(limit)
})

// Measured, not limited: kept to revisit the decision in docs/adr/0005.
test("worker row models on 100,000 rows × 100 columns", async ({ page }) => {
  const results = await measureRowModels(page, "/benchmark/worker-row-models")

  await report("Worker row models 100k × 100", [
    ["load", results.load.ms],
    ["load (main thread blocked)", results.load.blockedMs],
    ...operations.flatMap((name): [string, number][] => [
      [`${name.toLowerCase()} (median)`, results[name].median.ms],
      [
        `${name.toLowerCase()} (main thread blocked)`,
        results[name].median.blockedMs,
      ],
    ]),
  ])
})
