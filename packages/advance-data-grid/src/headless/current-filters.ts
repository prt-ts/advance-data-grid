import type { ColumnFiltersState } from "@tanstack/react-table"

import type { AdvancedFilterModel } from "@/headless/advanced-filter"
import { getQuickSearch } from "@/headless/quick-search-feature"

/** Every filter in force: a new kind of filter is added here. */
export interface CurrentFilters {
  columnFilters: ColumnFiltersState
  quickSearch: string
  /** Without incomplete conditions; `null` when it filters nothing. */
  advancedFilter: AdvancedFilterModel | null
}

export function getCurrentFilters(anyTable: unknown): CurrentFilters {
  const table = anyTable as {
    atoms: { columnFilters?: { get: () => ColumnFiltersState } }
    getActiveAdvancedFilter?: () => AdvancedFilterModel | null
  }
  return {
    columnFilters: table.atoms.columnFilters?.get() ?? [],
    quickSearch: getQuickSearch(table),
    advancedFilter: table.getActiveAdvancedFilter?.() ?? null,
  }
}

export const hasCurrentFilters = ({
  columnFilters,
  quickSearch,
  advancedFilter,
}: CurrentFilters) =>
  columnFilters.length > 0 || quickSearch !== "" || advancedFilter !== null
