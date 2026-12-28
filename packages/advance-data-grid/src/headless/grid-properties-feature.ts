import {
  assignPrototypeAPIs,
  assignTableAPIs,
  functionalUpdate,
  setStateSlice,
  type OnChangeFn,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"

import { createContext, type Context, type ReactNode } from "react"

import type { GrandTotalRowPosition } from "@/headless/aggregation-feature"
import type { DataGridDensity } from "@/headless/density-feature"
import type { LayoutStateProvider } from "@/headless/grid-layout-feature"
import type { GroupLayout } from "@/headless/group-tree-feature"
import type { EnterDirection } from "@/headless/keyboard-navigation-feature"
import type { EditMode } from "@/headless/row-editing-feature"
import type { NavigationMode } from "@/headless/row-navigation-feature"
import type { RowSelectAllScope } from "@/headless/row-select-all-feature"

export type DataGridFontSize = "small" | "medium" | "large"

/** What a user changed in the Properties panel. Each key replaces the prop of the same name; a missing key keeps the prop. */
export interface DataGridProperties {
  density?: DataGridDensity
  fontSize?: DataGridFontSize
  striped?: "rows" | "columns" | false
  bordered?: boolean
  highlightRow?: boolean
  wrapText?: boolean
  fillWidth?: boolean
  animate?: boolean
  enableFilterRow?: boolean
  groupPanel?: boolean
  /** Set by "Make tree by this column" in the column menu. */
  groupLayout?: GroupLayout
  stickyGroups?: boolean
  statusBar?: boolean
  rowNumbers?: boolean
  grandTotalRow?: GrandTotalRowPosition | false
  pivotTotals?: boolean
  enablePagination?: boolean
  rowSelectAllScope?: RowSelectAllScope
  navigationMode?: NavigationMode
  editMode?: EditMode
  enterDirection?: EnterDirection
  editorIcons?: "editing" | "always"
  enableFillHandle?: boolean
  enableColumnSelection?: boolean
  copyHeaders?: boolean
}

export interface PropertyItemBase {
  /** Stable id, used to remove or reorder items (built-ins: `density`, `wrapText`, `expandAll`, ...). */
  id: string
  label: string
  /** Items with the same section sit together: `actions`, `appearance`, `show`, `rows`, `editing`, or a heading of your own. */
  section: string
  disabled?: boolean
}

/** One setting or button of the Properties panel. */
export type DataGridPropertyItem = PropertyItemBase &
  (
    | {
        kind: "action"
        /** Shown before the label. */
        icon?: ReactNode
        onSelect: () => void
      }
    | {
        kind: "switch"
        checked: boolean
        onCheckedChange: (checked: boolean) => void
      }
    | {
        kind: "choice"
        value: string
        options: { value: string; label: string }[]
        onValueChange: (value: string) => void
      }
  )

export interface DataGridPropertyItemsContext {
  /** The built-in property values in use, from the user's choices and your props. */
  properties: DataGridProperties
}

export interface TableState_GridProperties {
  properties: DataGridProperties
}

export interface TableOptions_GridProperties {
  /** Add, remove or reorder the items of the Properties panel: receives the built-in ones that apply and returns the panel's items. */
  propertyItems?: (
    items: DataGridPropertyItem[],
    context: DataGridPropertyItemsContext
  ) => DataGridPropertyItem[]
  /** Receives changes to the `properties` state. */
  onPropertiesChange?: OnChangeFn<DataGridProperties>
  /** Text size of the headers and cells; `"medium"` when omitted. */
  fontSize?: DataGridFontSize
  /** Tints the row that has the focus. */
  highlightRow?: boolean
  /** Adds a column that numbers the rows shown. */
  rowNumbers?: boolean
}

export interface Table_GridProperties {
  /** What the user changed in the Properties panel. */
  getProperties: () => DataGridProperties
  /** Sets the `properties` state: values that replace the props of the same names. */
  setProperties: (updater: Updater<DataGridProperties>) => void
  /** Back to `initialState.properties`, or to the props alone with `true`. */
  resetProperties: (defaultState?: boolean) => void
}

export interface Row_GridProperties {
  /** The row's number among the rows shown, over all pages, from 1; `undefined` for group rows and rows that aren't shown. */
  getRowNumber: () => number | undefined
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    gridPropertiesFeature: TableFeature
  }
  interface TableState_FeatureMap {
    gridPropertiesFeature: TableState_GridProperties
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridPropertiesFeature: TableOptions_GridProperties
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridPropertiesFeature: Table_GridProperties
  }
  interface Row_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    gridPropertiesFeature: Row_GridProperties
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

const onOff = [true, false]
const propertyValues: Record<keyof DataGridProperties, unknown[]> = {
  density: ["compact", "normal", "comfortable"],
  fontSize: ["small", "medium", "large"],
  striped: ["rows", "columns", false],
  bordered: onOff,
  highlightRow: onOff,
  wrapText: onOff,
  fillWidth: onOff,
  animate: onOff,
  enableFilterRow: onOff,
  groupPanel: onOff,
  groupLayout: ["columns", "tree"],
  stickyGroups: onOff,
  statusBar: onOff,
  rowNumbers: onOff,
  grandTotalRow: ["top", "bottom", false],
  pivotTotals: onOff,
  enablePagination: onOff,
  rowSelectAllScope: ["all", "filtered"],
  navigationMode: ["cell", "row"],
  editMode: ["cell", "row"],
  enterDirection: ["row", "column"],
  editorIcons: ["editing", "always"],
  enableFillHandle: onOff,
  enableColumnSelection: onOff,
  copyHeaders: onOff,
}

// drawn by the UI, not read from the table's options
const uiProperties = new Set([
  "striped",
  "bordered",
  "animate",
  "groupPanel",
  "statusBar",
])

const optionKeys = Object.keys(propertyValues).filter(
  (key) => !uiProperties.has(key)
) as Exclude<
  keyof DataGridProperties,
  "striped" | "bordered" | "animate" | "groupPanel" | "statusBar"
>[]

/** The options with the user's choices in place. Names every key: the table keeps the last value of a missing one. */
export function withPropertyOptions<TOptions extends DataGridProperties>(
  options: TOptions,
  properties: DataGridProperties
): TOptions {
  const next = { ...options }
  for (const key of optionKeys) {
    Object.assign(next, { [key]: properties[key] ?? options[key] })
  }
  return next
}

function restoreProperties(saved: unknown): DataGridProperties | undefined {
  if (typeof saved !== "object" || saved === null) return undefined
  return Object.fromEntries(
    Object.entries(saved).filter(
      ([key, value]) =>
        Object.hasOwn(propertyValues, key) &&
        propertyValues[key as keyof DataGridProperties].includes(value)
    )
  )
}

let lookContext: Context<DataGridProperties> | undefined

/** What the user chose for the look of the Grid around this one; Grids in its Detail Rows follow it. */
// created on first use so the headless entry stays importable from server code
export function getInheritedLookContext() {
  return (lookContext ??= createContext<DataGridProperties>({}))
}

/** The choices that Grids in Detail Rows follow. */
export const inheritedLook = ({
  density,
  fontSize,
  striped,
  bordered,
  highlightRow,
  wrapText,
  animate,
}: DataGridProperties): DataGridProperties =>
  Object.fromEntries(
    Object.entries({
      density,
      fontSize,
      striped,
      bordered,
      highlightRow,
      wrapText,
      animate,
    }).filter(([, value]) => value !== undefined)
  )

export const rowNumberColumnId = "row-number"

const controlColumnIds = new Set(["drag", "select"])

/** The row number column, after the drag handles and checkboxes. */
export function addRowNumberColumn<TColumn extends { id?: string }>(
  columns: readonly TColumn[]
): TColumn[] {
  if (columns.some(({ id }) => id === rowNumberColumnId)) return [...columns]
  const column = {
    id: rowNumberColumnId,
    header: ({ table }: { table: NumberTable }) =>
      table.getText().rowNumberColumn,
    cell: ({ row }: { row: Row_GridProperties }) => row.getRowNumber(),
    size: 56,
    enableSorting: false,
    enableColumnFilter: false,
    enableHiding: false,
    enableReordering: false,
    fixed: "auto",
    enableCellSelection: false,
    enableCellFlash: false,
    columnMenuTrigger: "none",
    skeleton: () => null,
  } as unknown as TColumn
  const first = columns.findIndex(
    ({ id }) => id === undefined || !controlColumnIds.has(id)
  )
  const at = first < 0 ? columns.length : first
  return [...columns.slice(0, at), column, ...columns.slice(at)]
}

interface NumberedRow {
  id: string
  subRows: NumberedRow[]
  getIsExpanded?: () => boolean
  getIsGrouped?: () => boolean
  getDisplayIndex: () => number
}
interface NumberTable {
  atoms: { expanded?: { get: () => unknown } }
  getIsClientPaging?: () => boolean
  getText: () => { rowNumberColumn: string }
  getIsServerRowModel?: () => boolean
  getIsServerPaging?: () => boolean
  getServerRowOffset: () => number
  getPrePaginatedRowModel: () => { rows: NumberedRow[] }
}

const rowNumbers = new WeakMap<
  object,
  { paging: boolean; expanded: unknown; numbers: Map<string, number> }
>()

function numberOf(table: NumberTable, row: NumberedRow) {
  if (row.getIsGrouped?.()) return undefined
  if (table.getIsServerRowModel?.()) {
    const index = row.getDisplayIndex()
    if (index < 0) return undefined
    return (
      index + 1 + (table.getIsServerPaging?.() ? table.getServerRowOffset() : 0)
    )
  }
  const { rows } = table.getPrePaginatedRowModel()
  // pages hold whole branches, so the open ones aren't listed among the rows yet
  const paging = table.getIsClientPaging?.() ?? false
  const expanded = paging ? table.atoms.expanded?.get() : undefined
  let last = rowNumbers.get(rows)
  if (!last || last.paging !== paging || last.expanded !== expanded) {
    const numbers = new Map<string, number>()
    const walk = (shown: NumberedRow[]) => {
      for (const next of shown) {
        if (!next.getIsGrouped?.()) numbers.set(next.id, numbers.size + 1)
        if (paging && next.getIsExpanded?.()) walk(next.subRows)
      }
    }
    walk(rows)
    last = { paging, expanded, numbers }
    rowNumbers.set(rows, last)
  }
  return last.numbers.get(row.id)
}

interface PropertiesTable {
  atoms: { properties: { get: () => DataGridProperties } }
  initialState: Partial<TableState_GridProperties>
  setProperties: (updater: Updater<DataGridProperties>) => void
}

export const gridPropertiesFeature: TableFeature & LayoutStateProvider = {
  layoutState: { properties: { restore: restoreProperties } },
  getInitialState: (state) => ({ properties: {}, ...state }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as PropertiesTable
    assignTableAPIs("gridPropertiesFeature", anyTable, {
      table_getProperties: { fn: () => table.atoms.properties.get() },
      table_setProperties: {
        fn: (updater: Updater<DataGridProperties>) =>
          setStateSlice(
            anyTable,
            "properties" as never,
            ((old: DataGridProperties) =>
              functionalUpdate(updater, old)) as never
          ),
      },
      table_resetProperties: {
        fn: (defaultState?: boolean) =>
          table.setProperties(
            defaultState ? {} : (table.initialState.properties ?? {})
          ),
      },
    })
  },
  assignRowPrototype: (prototype, table) => {
    assignPrototypeAPIs("gridPropertiesFeature", prototype, table, {
      row_getRowNumber: {
        fn: (row) =>
          numberOf(
            row.table as unknown as NumberTable,
            row as unknown as NumberedRow
          ),
      },
    })
  },
}
