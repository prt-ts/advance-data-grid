import type {
  RowData,
  TableFeature,
  TableFeatures,
} from "@tanstack/react-table"

/** Which key held while sorting adds a column to the sort. `"ctrl"` is Ctrl or Cmd. */
export type MultiSortModifier = "shift" | "ctrl" | "either" | "none"

export interface TableOptions_MultiSortModifier {
  /** `"either"` (Shift or Ctrl/Cmd) when omitted; `"none"` turns multi-sort off. */
  multiSortModifier?: MultiSortModifier
}

interface ModifierEvent {
  shiftKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
}

export function isMultiSortModifierEvent(
  event: unknown,
  modifier: MultiSortModifier = "either"
): boolean {
  if (!event || typeof event !== "object") return false
  const { shiftKey, ctrlKey, metaKey } = event as ModifierEvent
  const shift = !!shiftKey
  const ctrl = !!ctrlKey || !!metaKey
  switch (modifier) {
    case "shift":
      return shift
    case "ctrl":
      return ctrl
    case "either":
      return shift || ctrl
    case "none":
      return false
  }
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    multiSortModifierFeature: TableFeature
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    multiSortModifierFeature: TableOptions_MultiSortModifier
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

// Registered after rowSortingFeature so its isMultiSortEvent default wins.
export const multiSortModifierFeature: TableFeature = {
  getDefaultTableOptions(table) {
    const options = () => table.options as TableOptions_MultiSortModifier
    return {
      isMultiSortEvent: (event: unknown) =>
        isMultiSortModifierEvent(event, options().multiSortModifier),
    }
  },
}
