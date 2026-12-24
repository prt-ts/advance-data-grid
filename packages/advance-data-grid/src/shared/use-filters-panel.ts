"use client"

import type { RowData } from "@tanstack/react-table"
import { useState } from "react"

import { isColumnFilterActive } from "@/headless/condition-filter-feature"
import type { GridColumn } from "@/headless/features"
import { getQuickSearch } from "@/headless/quick-search-feature"
import { columnLabel } from "@/shared/column-label"
import type { AnyDataGrid } from "@/shared/data-grid-context"

/** The active filters, and the columns a filter can be added for. */
export function useFiltersPanel(grid: AnyDataGrid) {
  const text = grid.getText()
  // Columns opened or edited here stay listed while their filter is incomplete.
  const [kept, setKept] = useState<string[]>([])
  const active = grid.atoms.columnFilters
    .get()
    .filter((filter) => {
      const column = grid.getColumn(filter.id)
      return column && isColumnFilterActive(column, filter.value)
    })
    .map((filter) => filter.id)
  const listed = [...kept, ...active.filter((id) => !kept.includes(id))]
    .map((id) => grid.getColumn(id))
    .filter((column): column is GridColumn<RowData> => !!column)
  const keep = (columnId: string) => {
    if (kept.includes(columnId)) return
    setKept(
      listed.some((column) => column.id === columnId)
        ? listed.map((column) => column.id)
        : [...listed.map((column) => column.id), columnId]
    )
  }
  const addable = grid
    .getAllLeafColumns()
    .filter(
      (column) =>
        column.getHasFilterUI() && !listed.some(({ id }) => id === column.id)
    )
  const search = getQuickSearch(grid)
  const advanced = !!grid.atoms.advancedFilter.get()?.children.length
  const hasFilters = listed.length > 0 || search !== "" || advanced

  return {
    add: {
      label: text.filtersPanelAdd,
      disabled: addable.length === 0,
      options: [
        { value: "", label: text.filtersPanelAddPlaceholder },
        ...addable.map((column) => ({
          value: column.id,
          label: columnLabel(column),
        })),
      ],
      onChange: (columnId: string) => {
        if (columnId) keep(columnId)
      },
    },
    clearAll: hasFilters
      ? {
          label: text.clearFilters,
          onClick: () => {
            setKept([])
            grid.clearAllFilters()
          },
        }
      : undefined,
    emptyText: hasFilters ? undefined : text.filtersPanelEmpty,
    search:
      search === ""
        ? undefined
        : {
            query: search,
            label: text.filtersPanelQuickSearch,
            clearLabel: text.clearQuickSearch,
            onClear: () => grid.setGlobalFilter(undefined),
          },
    advanced: advanced
      ? {
          label: text.advancedFilter,
          clearLabel: text.clearAdvancedFilter,
          onClear: () => {
            grid.resetAdvancedFilter(true)
          },
        }
      : undefined,
    columns: listed.map((column) => {
      const label = columnLabel(column)
      return {
        column,
        entry: {
          label,
          clearLabel: text.clearColumnFilter({ column: label }),
          onFocus: () => keep(column.id),
          onClear: () => {
            setKept((ids) => ids.filter((id) => id !== column.id))
            column.setFilterValue(undefined)
          },
        },
      }
    }),
  }
}

/** The state that decides what the filters panel lists. */
export const filtersPanelState = (
  state: ReturnType<AnyDataGrid["store"]["get"]>
) => ({
  columnFilters: state.columnFilters,
  globalFilter: state.globalFilter,
  advancedFilter: state.advancedFilter,
})
