import type { WranglerChange } from "@/shared/wrangler/diff"
import type { WranglerSuggestionKind } from "@/shared/wrangler/suggestions"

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
  export: "Export",
  exportCsv: "CSV",
  exportJson: "JSON",
  exportExcel: "Excel, all sheets",
  view: "View",
  columnCharts: "Charts in column headers",
  analysisOnClick: "Analysis of the clicked column",
  gridTab: "Grid",
  json: "Raw JSON",
  jsonRows: ({ shown, total }: { shown: string; total: string }) =>
    `First ${shown} of ${total} rows`,
  copyJson: "Copy all rows",
  filters: "Filters",
  shownRows: ({ shown, total }: { shown: string; total: string }) =>
    `${shown} of ${total} rows shown`,
  clearFilters: "Clear search and filters",
  rowNumber: "Row number",
  sheets: "Sheets",
  mainSheet: "Data",
  /** What a tab's row count and dot mean. */
  sheetDetails: ({
    rows,
    changed,
  }: {
    rows: WranglerCount
    changed: boolean
  }) =>
    `${rows.label} ${rows.count === 1 ? "row" : "rows"}${changed ? ", unsaved changes" : ""}`,
  sheetActions: ({ sheet }: { sheet: string }) => `Sheet actions: ${sheet}`,
  removeSheet: ({ sheet }: { sheet: string }) => `Remove sheet: ${sheet}`,
  extractedSheet: ({ sheet }: { sheet: string }) => `${sheet} extract`,
  transposedSheet: ({ sheet }: { sheet: string }) => `${sheet} transposed`,
  selection: "Selection",
  selectedRows: (rows: WranglerCount) =>
    `${rows.label} ${rows.count === 1 ? "row" : "rows"}`,
  selectedColumns: (columns: WranglerCount) =>
    `${columns.label} ${columns.count === 1 ? "column" : "columns"}`,
  /** Short names for the bar of a selection; the full ones are their tooltips. */
  shortActions: {
    remove: "Remove",
    extract: "Extract",
    transpose: "Transpose",
  },
  removeRows: "Remove rows",
  removeColumns: "Remove columns",
  extract: "Extract to new sheet",
  transpose: "Transpose to new sheet",
  transposeLimit: ({ limit }: { limit: string }) =>
    `Transposes up to ${limit} rows`,
  clearSelection: "Clear selection",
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
  nestedItems: (items: WranglerCount) =>
    `${items.label} ${items.count === 1 ? "item" : "items"}`,
  nestedFields: (fields: WranglerCount) =>
    `${fields.label} ${fields.count === 1 ? "field" : "fields"}`,
  openNested: ({ name, content }: { name: string; content: string }) =>
    `Open ${name}: ${content}`,
  nestedPath: "Path",
  previousNested: "Previous row",
  nextNested: "Next row",
  nestedSheet: "Open as new sheet",
  loadingData: "Loading data…",
  noData: "There is no data to show",
  nestedRow: ({ column, row }: { column: string; row: string }) =>
    `${column}, row ${row}`,
  nestedItem: ({ item }: { item: string }) => `item ${item}`,
  nestedItemField: ({ column, item }: { column: string; item: string }) =>
    `${column}, item ${item}`,
  nestedField: "field",
  nestedValue: "value",
  types: {
    text: "Text",
    number: "Number",
    boolean: "True or false",
    date: "Date",
  },
  headerMissing: ({ percent }: { percent: string }) => `${percent} missing`,
  headerDistinct: ({ count }: { count: string }) => `${count} distinct`,
  distributionTitle: "Distribution",
  distribution: ({ column }: { column: string }) => `Distribution of ${column}`,
  distributionBar: ({ value, count }: { value: string; count: string }) =>
    `${value}: ${count}`,
  otherValues: "Other",
  summary: "Data summary",
  dataShape: "Shape",
  quality: "Quality",
  columnTypes: "Column types",
  suggestions: "Suggestions",
  noSuggestions: "No problems found",
  suggestion: {
    duplicateRows: "Repeated rows",
    numbersAsText: "Numbers stored as text",
    datesAsText: "Dates stored as text",
    extraSpaces: "Extra spaces",
    missingValues: "Missing values",
    mixedCase: "Same words in different case",
    oneValue: "Only one value",
  } as Record<WranglerSuggestionKind, string>,
  analysis: "Analysis",
  analysisOf: ({ column }: { column: string }) => `Analysis of ${column}`,
  closeAnalysis: "Close analysis",
  previousColumn: "Previous column",
  nextColumn: "Next column",
  sortAscending: "Sort ascending",
  sortDescending: "Sort descending",
  rename: "Rename",
  changeType: "Change type",
  remove: "Remove",
  valueCount: "Count",
  unique: "Unique",
  duplicates: "Duplicates",
  statistics: "Statistics",
  keepValue: ({ value }: { value: string }) => `Keep only rows with ${value}`,
  rows: "Rows",
  columns: "Columns",
  missingCells: "Missing values",
  rowsWithMissing: "Rows with missing values",
  duplicateRows: "Duplicate rows",
  type: "Type",
  missing: "Missing",
  sum: "Sum",
  outliers: "Outliers",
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
  clearSteps: "Remove all",
  removeStep: ({ step }: { step: string }) => `Remove: ${step}`,
  stepSkipped: "Not run, because an earlier step failed",
}

export type WranglerText = typeof defaultWranglerText
