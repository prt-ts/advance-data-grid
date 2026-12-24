import type { WranglerChange } from "@/shared/wrangler/diff"

/** A number for choosing the plural, and the same number formatted for the locale. */
export interface WranglerCount {
  count: number
  label: string
}

/** Every text of `<DataWrangler>` except operations, which carry their own labels. */
export const defaultWranglerText = {
  shape: ({ rows, columns }: { rows: WranglerCount; columns: WranglerCount }) =>
    `${rows.label} ${rows.count === 1 ? "row" : "rows"} × ${columns.label} ${columns.count === 1 ? "column" : "columns"}`,
  undo: "Undo",
  redo: "Redo",
  exportCsv: "Export CSV",
  showCode: "Show code",
  hideCode: "Hide code",
  code: "Generated pandas code",
  copyCode: "Copy code",
  codeCopied: "Copied",
  copyFailed: "Couldn't copy",
  panel: "Data tools",
  preview: ({ operation }: { operation: string }) => `Preview: ${operation}`,
  viewingStep: ({ step }: { step: string }) => `Viewing: ${step}`,
  viewingOriginal: "Viewing the original data",
  backToLatest: "Back to latest",
  noChanges: "No changes",
  rowsRemoved: (rows: WranglerCount) =>
    `${rows.label} ${rows.count === 1 ? "row" : "rows"} removed`,
  rowsReplaced: (rows: WranglerCount) =>
    `${rows.label} new ${rows.count === 1 ? "row" : "rows"}`,
  columnsAdded: (columns: WranglerCount) =>
    `${columns.label} ${columns.count === 1 ? "column" : "columns"} added`,
  columnsRemoved: (columns: WranglerCount) =>
    `${columns.label} ${columns.count === 1 ? "column" : "columns"} removed`,
  columnsChanged: (columns: WranglerCount) =>
    `${columns.label} ${columns.count === 1 ? "column" : "columns"} changed`,
  changes: {
    added: "New",
    removed: "Removed",
    changed: "Changed",
  } as Record<WranglerChange, string>,
  missingValue: "missing",
  types: {
    text: "Text",
    number: "Number",
    boolean: "True or false",
    date: "Date",
  },
  headerMissing: ({ percent }: { percent: string }) => `${percent} missing`,
  headerDistinct: ({ count }: { count: string }) => `${count} distinct`,
  distribution: ({ column }: { column: string }) => `Distribution of ${column}`,
  distributionBar: ({ value, count }: { value: string; count: string }) =>
    `${value}: ${count}`,
  otherValues: "Other",
  summary: "Data summary",
  summaryOf: "Show",
  allData: "All data",
  rows: "Rows",
  columns: "Columns",
  missingCells: "Missing cells",
  rowsWithMissing: "Rows with missing values",
  duplicateRows: "Duplicate rows",
  type: "Type",
  missing: "Missing",
  distinct: "Distinct values",
  minimum: "Minimum",
  maximum: "Maximum",
  mean: "Mean",
  median: "Median",
  standardDeviation: "Standard deviation",
  lowerQuartile: "25%",
  upperQuartile: "75%",
  shortest: "Shortest text",
  longest: "Longest text",
  mostCommon: "Most common values",
  operations: "Operations",
  searchOperations: "Search operations…",
  noOperations: "No operations match",
  chooseColumn: "Choose a column",
  noColumns: "No column of the right type",
  yes: "True",
  no: "False",
  addAggregation: "Add aggregation",
  aggregationFunction: "Function",
  aggregationColumn: "Column",
  removeAggregation: "Remove aggregation",
  apply: "Apply",
  update: "Update step",
  discard: "Discard",
  steps: "Cleaning steps",
  noSteps: "Operations you apply are listed here.",
  originalData: "Original data",
  editStep: ({ step }: { step: string }) => `Edit: ${step}`,
  removeStep: ({ step }: { step: string }) => `Remove: ${step}`,
  stepSkipped: "Not run, because an earlier step failed",
}

export type WranglerText = typeof defaultWranglerText
