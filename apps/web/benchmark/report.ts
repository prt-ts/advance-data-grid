import { appendFile } from "node:fs/promises"

import { test } from "@playwright/test"

type Measurement = [name: string, ms: number, limitMs?: number]

export async function report(title: string, measurements: Measurement[]) {
  const lines = measurements.map(
    ([name, ms, limitMs]) =>
      `| ${title} | ${name} | ${ms.toFixed(1)} ms | ${limitMs === undefined ? "—" : `${limitMs} ms`} |`
  )
  for (const line of lines) {
    test.info().annotations.push({ type: "benchmark", description: line })
    console.log(line)
  }
  const summary = process.env.GITHUB_STEP_SUMMARY
  if (summary) await appendFile(summary, lines.join("\n") + "\n")
}

export function percentile(values: number[], fraction: number) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[
    Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))
  ]!
}

export function median(values: number[]) {
  return percentile(values, 0.5)
}
