import type {
  Row,
  RowData,
  TableFeature,
  TableFeatures,
} from "@tanstack/react-table"
import type { KeyboardEvent, MouseEvent } from "react"

/** What the user moves over and clicks: single cells, or whole rows. */
export type NavigationMode = "cell" | "row"

/** The click or the Enter key that activated a row; its `ctrlKey` and `metaKey` tell whether to open a new tab. */
export type RowActivateEvent =
  MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>

export interface TableOptions_RowNavigation<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  /** `"row"` makes the row the thing to focus and click, for lists whose rows open something. It turns off Cell Ranges, the Fill Handle and editing. Default `"cell"`. */
  navigationMode?: NavigationMode
  /** Called when the user clicks a row or presses Enter on it, with `navigationMode="row"`. Controls in the row keep their own clicks, and Group Rows open or close instead. */
  onRowActivate?: (row: Row<TFeatures, TData>, event: RowActivateEvent) => void
}

declare module "@tanstack/table-core" {
  interface Plugins {
    rowNavigationFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    rowNavigationFeature: TableOptions_RowNavigation<TFeatures, TData>
  }
}

/** Whether the user moves over rows instead of cells. */
export const isRowNavigation = (table: { options?: object }) =>
  (table.options as { navigationMode?: NavigationMode } | undefined)
    ?.navigationMode === "row"

interface CellOptions {
  navigationMode?: NavigationMode
  onRowActivate?: unknown
  enableCellSelection?: unknown
  enableCellRangeSelection?: boolean
  enableColumnSelection?: boolean
  enableFillHandle?: boolean
}

/** The options with what only makes sense for cells turned off in row navigation. Names every key: the table keeps the last value of a missing one. */
export function withRowNavigation<TOptions extends CellOptions>(
  options: TOptions
): TOptions {
  const cells = options.navigationMode !== "row"
  return {
    ...options,
    navigationMode: options.navigationMode,
    onRowActivate: options.onRowActivate,
    enableCellSelection: cells && (options.enableCellSelection ?? true),
    enableCellRangeSelection:
      cells && (options.enableCellRangeSelection ?? true),
    enableColumnSelection: cells && options.enableColumnSelection,
    enableFillHandle: cells && options.enableFillHandle,
  }
}

/** Rows as the thing to focus, click and open; the UI reads the options. */
export const rowNavigationFeature: TableFeature = {}
