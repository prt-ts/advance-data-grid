import {
  builtInWranglerOperations,
  type WranglerOperation,
  type WranglerParams,
} from "@/shared/wrangler/operations"
import { pyHelpers } from "@/shared/wrangler/python"
import {
  createWranglerTable,
  WranglerError,
  wranglerRecords,
  type WranglerColumnInput,
  type WranglerRecord,
  type WranglerTable,
} from "@/shared/wrangler/table"

/** One applied operation. Plain data, so a list of steps survives JSON. */
export interface WranglerStep {
  id: string
  operation: string
  params: WranglerParams
}

export interface WranglerStepResult {
  step: WranglerStep
  /** Missing when the operation isn't registered. */
  operation: WranglerOperation | undefined
  before: WranglerTable
  after: WranglerTable
  /** Why the step failed; it and the steps after it change nothing. */
  error?: string
  /** True for steps after a failed one. */
  skipped: boolean
}

interface CachedStep {
  before: WranglerTable
  operation: WranglerOperation
  after: WranglerTable
}

const cache = new WeakMap<WranglerStep, CachedStep>()

export function tryOperation(
  operation: WranglerOperation,
  table: WranglerTable,
  params: WranglerParams
): { table: WranglerTable; error?: string } {
  try {
    return { table: operation.apply(table, params) }
  } catch (error) {
    if (!(error instanceof WranglerError)) throw error
    return { table, error: error.message }
  }
}

/** Runs the steps in order and stops at the first that fails. Unchanged steps are not run again. */
export function runWranglerSteps(
  table: WranglerTable,
  steps: readonly WranglerStep[],
  operations: readonly WranglerOperation[] = builtInWranglerOperations
): WranglerStepResult[] {
  let current = table
  let failed = false
  return steps.map((step): WranglerStepResult => {
    const operation = operations.find((item) => item.id === step.operation)
    const result = { step, operation, before: current, after: current }
    if (failed) return { ...result, skipped: true }
    if (!operation) {
      failed = true
      return {
        ...result,
        skipped: false,
        error: `There is no operation "${step.operation}".`,
      }
    }
    const cached = cache.get(step)
    if (cached?.before === current && cached.operation === operation) {
      current = cached.after
      return { ...result, after: current, skipped: false }
    }
    const { table: after, error } = tryOperation(
      operation,
      current,
      step.params
    )
    if (error !== undefined) {
      failed = true
      return { ...result, skipped: false, error }
    }
    cache.set(step, { before: current, operation, after })
    current = after
    return { ...result, after, skipped: false }
  })
}

/** Whether a step failed, so that steps after it never run. */
export const hasFailedStep = (results: readonly WranglerStepResult[]) =>
  results.some(({ error }) => error !== undefined)

/** Cleans rows with saved steps, without any UI. Throws a `WranglerError` when a step fails. */
export function applyWranglerSteps(
  data: readonly object[],
  steps: readonly WranglerStep[],
  {
    columns,
    operations,
  }: {
    columns?: readonly WranglerColumnInput[]
    operations?: readonly WranglerOperation[]
  } = {}
): WranglerRecord[] {
  const table = createWranglerTable(data, columns)
  const results = runWranglerSteps(table, steps, operations)
  const failure = results.find((result) => result.error !== undefined)
  if (failure) throw new WranglerError(failure.error)
  return wranglerRecords(results.at(-1)?.after ?? table)
}

const rowOperations = new Set(["dropRows", "editCells"])

/** A pandas `clean_data` function that does what the steps do. Failed and skipped steps are left out. */
export function wranglerPandasCode(
  results: readonly WranglerStepResult[]
): string {
  const applied = results.filter(
    ({ operation, error, skipped }) =>
      operation && !skipped && error === undefined
  )
  const body = applied.flatMap(({ step, operation, before }) => [
    // a line break in a column name must not end the comment
    `# ${operation!.describe(step.params).replace(/\p{Cc}/gu, " ")}`,
    ...operation!.toPandas(step.params, before),
  ])
  // these find rows by their number, whatever index the data came with
  if (applied.some(({ step }) => rowOperations.has(step.operation))) {
    body.unshift("# Number the rows from 0", "df = df.reset_index(drop=True)")
  }
  // a helper may call another one
  const needed = new Set<string>()
  const find = (code: string) => {
    for (const [name, lines] of Object.entries(pyHelpers)) {
      if (needed.has(name) || !new RegExp(`\\b${name}\\b`).test(code)) continue
      needed.add(name)
      find(lines.join("\n"))
    }
  }
  find(body.join("\n"))
  const helpers = Object.entries(pyHelpers).flatMap(([name, lines]) =>
    needed.has(name) ? [...lines, "", ""] : []
  )
  const code = [...helpers, ...body].join("\n")
  const imports = [
    ...(/\bjson\./.test(code) ? ["import json"] : []),
    ...(/\bre\.escape\(/.test(code) ? ["import re"] : []),
    ...(/\bnp\./.test(code) ? ["import numpy as np"] : []),
    ...(/\bpd\./.test(code) ? ["import pandas as pd"] : []),
  ]
  return [
    ...(imports.length ? [...imports, ""] : []),
    ...helpers,
    "def clean_data(df):",
    ...[...body, "return df"].map((line) => `    ${line}`),
    "",
    "df_clean = clean_data(df.copy())",
    "",
  ].join("\n")
}
