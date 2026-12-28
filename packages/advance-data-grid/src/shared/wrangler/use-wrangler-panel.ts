import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import {
  paramsForColumn,
  type WranglerOperation,
} from "@/shared/wrangler/operations"
import {
  profileWranglerColumn,
  profileWranglerTable,
  topShownValues,
} from "@/shared/wrangler/profile"
import { hasFailedStep } from "@/shared/wrangler/steps"
import { suggestWranglerSteps } from "@/shared/wrangler/suggestions"
import {
  dateText,
  valueText,
  type WranglerColumnType,
} from "@/shared/wrangler/table"
import {
  formatNumber,
  formatPercent,
  typeMark,
  useWrangler,
} from "@/shared/wrangler/wrangler-context"

export type WranglerFact = [label: string, value: string]

/** A share of the data, drawn as a bar. */
export interface WranglerShare {
  label: string
  value: string
  /** From 0 to 100. */
  percent: number
}

/** What the data summary shows about the whole table. */
export function useTableSummary() {
  const { wrangler, text, locale } = useWrangler()
  const table = useDeferredValue(wrangler.table)
  const profile = useMemo(() => profileWranglerTable(table), [table])
  const show = (count: number) => ({
    count,
    label: formatNumber(count, locale),
  })
  const share = (label: string, part: number, whole: number) => ({
    label,
    value: `${formatNumber(part, locale)} (${formatPercent(part, whole, locale)})`,
    percent: whole ? (part / whole) * 100 : 0,
  })
  const types = Object.keys(typeMark) as WranglerColumnType[]
  return {
    shape: text.shape({
      rows: show(profile.rows),
      columns: show(profile.columns),
    }),
    quality: [
      share(
        text.missingCells,
        profile.missingCells,
        profile.rows * profile.columns
      ),
      share(text.rowsWithMissing, profile.rowsWithMissing, profile.rows),
      share(text.duplicateRows, profile.duplicateRows, profile.rows),
    ] satisfies WranglerShare[],
    types: types.flatMap((type) => {
      const { length } = table.columns.filter((column) => column.type === type)
      return length
        ? [
            {
              type,
              mark: typeMark[type],
              label: text.types[type],
              count: formatNumber(length, locale),
            },
          ]
        : []
    }),
    columns: table.columns.map((column) => {
      const { missing, count } = profileWranglerColumn(column)
      return {
        name: column.name,
        mark: typeMark[column.type],
        typeName: text.types[column.type],
        missing: missing ? formatPercent(missing, count, locale) : undefined,
        missingLabel: missing
          ? text.headerMissing({
              percent: formatPercent(missing, count, locale),
            })
          : undefined,
        selected: wrangler.selectedColumn === column.name,
        select: () => wrangler.selectColumn(column.name),
      }
    }),
  }
}

/** Likely problems, each with the operation that fixes it. */
export function useSuggestions() {
  const { wrangler, text, locale } = useWrangler()
  const table = useDeferredValue(wrangler.table)
  const suggestions = useMemo(() => suggestWranglerSteps(table), [table])
  return suggestions
    .filter(({ operation }) =>
      wrangler.operations.some((item) => item.id === operation)
    )
    .map(({ kind, column, count, operation, params }) => ({
      key: `${kind}:${column ?? ""}`,
      title: text.suggestion[kind],
      column,
      count: formatNumber(count, locale),
      start: () => wrangler.startOperation(operation, params),
    }))
}

const shownValues = 8

/** Everything the analysis shows about the chosen column; `undefined` without one. */
export function useColumnAnalysis() {
  const { wrangler, text, locale, layout, readOnly } = useWrangler()
  const { view, table, selectedColumn, viewing, draft } = wrangler
  const at = view.columns.findIndex(({ name }) => name === selectedColumn)
  const shown = view.columns[at]
  const column = shown?.after ?? shown?.before
  if (!column) return undefined
  const { name, type } = column
  const profile = profileWranglerColumn(column)
  const { numbers, missing, count, distinct } = profile
  const present = count - missing
  const show = (value: unknown) =>
    typeof value === "number" ? formatNumber(value, locale) : valueText(value)
  const percent = (part: number) => formatPercent(part, count, locale)
  // a blank text would leave an empty label
  const label = (value: unknown) =>
    valueText(value).trim() ? show(value) : JSON.stringify(value)

  const statistics: WranglerFact[] = []
  if (profile.min !== undefined) {
    statistics.push([text.minimum, show(profile.min)])
    if (numbers) {
      statistics.push(
        [text.lowerQuartile, show(numbers.lowerQuartile)],
        [text.median, show(numbers.median)],
        [text.upperQuartile, show(numbers.upperQuartile)]
      )
    }
    statistics.push([text.maximum, show(profile.max)])
  }
  if (numbers) {
    statistics.push([text.mean, show(numbers.mean)])
    if (numbers.standardDeviation !== null) {
      statistics.push([text.standardDeviation, show(numbers.standardDeviation)])
    }
    statistics.push(
      [text.sum, show(numbers.sum)],
      [text.outliers, show(numbers.outliers)]
    )
  }
  if (profile.text) {
    statistics.push(
      [text.shortest, show(profile.text.shortest)],
      [text.longest, show(profile.text.longest)]
    )
  }

  const canChange =
    !readOnly &&
    viewing === "latest" &&
    !draft &&
    !hasFailedStep(wrangler.results) &&
    table.columns.some((item) => item.name === name)
  const has = (id: string) => wrangler.operations.some((item) => item.id === id)
  const sort = (direction: string) => () =>
    wrangler.applyOperation("sort", { column: name, direction })
  const top = topShownValues(column)
  const highest = top[0]?.count ?? 1
  const go = (step: number) => {
    const next = view.columns[at + step]
    return next && (() => wrangler.selectColumn(next.name))
  }
  return {
    column,
    title: text.analysisOf({ column: name }),
    typeMark: typeMark[type],
    typeName: text.types[type],
    close: layout.toggleAnalysis,
    previous: go(-1),
    next: go(1),
    cards: [
      [text.valueCount, show(present)],
      [text.unique, `${show(distinct)} (${percent(distinct)})`],
      [text.missing, `${show(missing)} (${percent(missing)})`],
      [text.duplicates, show(present - distinct)],
    ] satisfies WranglerFact[],
    statistics,
    range:
      profile.histogram && profile.min !== undefined
        ? ([show(profile.min), show(profile.max)] as const)
        : undefined,
    topValues: top.slice(0, shownValues).map(({ value, count: times }) => ({
      label: label(value),
      value: `${show(times)} (${percent(times)})`,
      percent: (times / highest) * 100,
      keepLabel: text.keepValue({ value: label(value) }),
      keep:
        // the form can't hold an empty text or infinity
        canChange &&
        has("filter") &&
        value !== "" &&
        (typeof value !== "number" || Number.isFinite(value))
          ? () =>
              wrangler.startOperation("filter", {
                column: name,
                condition: "equals",
                value:
                  value instanceof Date
                    ? dateText(value, true)
                    : valueText(value),
              })
          : undefined,
    })),
    actions: canChange
      ? [
          {
            id: "sortAscending" as const,
            needs: "sort",
            run: sort("ascending"),
          },
          {
            id: "sortDescending" as const,
            needs: "sort",
            run: sort("descending"),
          },
          {
            id: "rename" as const,
            needs: "renameColumn",
            run: () =>
              wrangler.startOperation("renameColumn", { column: name }),
          },
          {
            id: "changeType" as const,
            needs: "changeType",
            run: () => wrangler.startOperation("changeType", { column: name }),
          },
          {
            id: "remove" as const,
            needs: "dropColumns",
            run: () =>
              wrangler.applyOperation("dropColumns", { columns: [name] }),
          },
        ].flatMap(({ id, needs, run }) =>
          has(needs) ? [{ id, label: text[id], run }] : []
        )
      : [],
  }
}

/** The operations that match the search, by category. */
export function useOperationList() {
  const { wrangler } = useWrangler()
  const [query, setQuery] = useState("")
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = wrangler.operations.filter((operation) => {
    if (operation.fromSelection) return false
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

/** Opens a closed section while it holds a form; before effects, so the form can take focus. */
export function useOpenSection(needed: boolean) {
  const ref = useRef<HTMLDetailsElement>(null)
  useLayoutEffect(() => {
    if (needed && ref.current) ref.current.open = true
  }, [needed])
  return ref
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
    clear: results.length > 1 && !draft ? wrangler.clearSteps : undefined,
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
      edit:
        operation && !operation.fromSelection
          ? () => wrangler.editStep(step.id)
          : undefined,
      remove: () => wrangler.removeStep(step.id),
    })),
  }
}
