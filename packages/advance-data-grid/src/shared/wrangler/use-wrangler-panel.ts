import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"

import {
  paramsForColumn,
  type WranglerOperation,
} from "@/shared/wrangler/operations"
import {
  profileWranglerColumn,
  profileWranglerTable,
} from "@/shared/wrangler/profile"
import { valueText, type WranglerColumn } from "@/shared/wrangler/table"
import {
  formatNumber,
  formatPercent,
  useWrangler,
} from "@/shared/wrangler/wrangler-context"

export type WranglerFact = [label: string, value: string]

export function useTableFacts(): WranglerFact[] {
  const { wrangler, text, locale } = useWrangler()
  const table = useDeferredValue(wrangler.table)
  const profile = useMemo(() => profileWranglerTable(table), [table])
  const cells = profile.rows * profile.columns
  const share = (count: number, whole: number) =>
    `${formatNumber(count, locale)} (${formatPercent(count, whole, locale)})`
  return [
    [text.rows, formatNumber(profile.rows, locale)],
    [text.columns, formatNumber(profile.columns, locale)],
    [text.missingCells, share(profile.missingCells, cells)],
    [text.rowsWithMissing, share(profile.rowsWithMissing, profile.rows)],
    [text.duplicateRows, share(profile.duplicateRows, profile.rows)],
  ]
}

export function useColumnFacts(column: WranglerColumn) {
  const { text, locale } = useWrangler()
  const profile = profileWranglerColumn(column)
  const { numbers } = profile
  const show = (value: unknown) =>
    typeof value === "number" ? formatNumber(value, locale) : valueText(value)
  const facts: WranglerFact[] = [
    [text.type, text.types[column.type]],
    [
      text.missing,
      `${show(profile.missing)} (${formatPercent(profile.missing, profile.count, locale)})`,
    ],
    [text.distinct, show(profile.distinct)],
  ]
  if (profile.min !== undefined) {
    facts.push([text.minimum, show(profile.min)])
    if (numbers) {
      facts.push(
        [text.lowerQuartile, show(numbers.lowerQuartile)],
        [text.median, show(numbers.median)],
        [text.upperQuartile, show(numbers.upperQuartile)]
      )
    }
    facts.push([text.maximum, show(profile.max)])
  }
  if (numbers) {
    facts.push([text.mean, show(numbers.mean)])
    if (numbers.standardDeviation !== null) {
      facts.push([text.standardDeviation, show(numbers.standardDeviation)])
    }
  }
  if (profile.text) {
    facts.push(
      [text.shortest, show(profile.text.shortest)],
      [text.longest, show(profile.text.longest)]
    )
  }
  const mostCommon = profile.top.slice(0, 5).map((item): WranglerFact => [
    // a blank text would leave an empty label
    valueText(item.value).trim() || JSON.stringify(item.value),
    `${show(item.count)} (${formatPercent(item.count, profile.count, locale)})`,
  ])
  return { facts, mostCommon, hasHistogram: profile.histogram !== undefined }
}

/** The select that picks what the summary describes: all data or one column. */
export function useSummaryChoice() {
  const { wrangler, text } = useWrangler()
  const { columns } = wrangler.table
  const column = columns.find((item) => item.name === wrangler.selectedColumn)
  return {
    column,
    // the index, so a column named "" can be chosen too
    value: column ? String(columns.indexOf(column)) : "",
    onChange: (value: string) =>
      wrangler.selectColumn(
        value === "" ? null : (columns[Number(value)]?.name ?? null)
      ),
    options: [
      { value: "", label: text.allData },
      ...columns.map((item, index) => ({
        value: String(index),
        label: item.name,
      })),
    ],
  }
}

/** The operations that match the search, by category. */
export function useOperationList() {
  const { wrangler } = useWrangler()
  const [query, setQuery] = useState("")
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = wrangler.operations.filter((operation) => {
    const searched =
      `${operation.label} ${operation.category} ${operation.description}`.toLowerCase()
    return words.every((word) => searched.includes(word))
  })
  return {
    query,
    setQuery,
    categories: [...new Set(matches.map((item) => item.category))].map(
      (category) => ({
        category,
        operations: matches.filter(
          (operation) => operation.category === category
        ),
      })
    ),
    start: (operation: WranglerOperation) => {
      const column = wrangler.table.columns.find(
        (item) => item.name === wrangler.selectedColumn
      )
      wrangler.startOperation(
        operation.id,
        column && paramsForColumn(operation, column)
      )
    },
  }
}

/** Focuses the operation search after a form closes; the ref goes around both. */
export function useSearchFocus() {
  const contentRef = useRef<HTMLDivElement>(null)
  const open = useWrangler().wrangler.draft !== undefined
  const wasOpen = useRef(open)
  useEffect(() => {
    // the form is gone, so give the keyboard somewhere to go on
    if (wasOpen.current && !open) {
      contentRef.current?.querySelector("input")?.focus()
    }
    wasOpen.current = open
  }, [open])
  return contentRef
}

/** The applied steps, each with what its buttons do. */
export function useStepList() {
  const { wrangler } = useWrangler()
  const { results, viewedStepId, viewStep, draft } = wrangler
  const toggle = (id: string) => viewStep(viewedStepId === id ? null : id)
  return {
    original: {
      "aria-pressed": viewedStepId === "original",
      disabled: !!draft,
      onClick: () => toggle("original"),
    },
    steps: results.map(({ step, operation, error, skipped }, index) => ({
      id: step.id,
      number: index + 1,
      label: operation?.describe(step.params) ?? step.operation,
      error,
      skipped,
      editing: draft?.stepId === step.id,
      viewProps: {
        "aria-pressed": viewedStepId === step.id,
        disabled: !!draft || skipped || error !== undefined,
        onClick: () => toggle(step.id),
      },
      edit: operation ? () => wrangler.editStep(step.id) : undefined,
      remove: () => wrangler.removeStep(step.id),
    })),
  }
}
