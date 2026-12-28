"use client"

import type { RowData } from "@tanstack/react-table"
import { useContext, useMemo, type ComponentProps } from "react"

import {
  getCurrentFilters,
  hasCurrentFilters,
} from "@/headless/current-filters"
import type { DataGridInstance } from "@/headless/features"
import { fitColumnsToContent } from "@/headless/fit-column-to-content"
import { isFixedColumn } from "@/headless/fixed-column-feature"
import {
  getInheritedLookContext,
  type DataGridProperties,
  type DataGridPropertyItem,
} from "@/headless/grid-properties-feature"
import { isRowNavigation } from "@/headless/row-navigation-feature"
import {
  PropertyDefaultsContext,
  type AnyDataGrid,
  type PropertyDefaults,
} from "@/shared/data-grid-context"
import { defaultPageSizeOptions } from "@/shared/use-pagination"

export interface DataGridPropertiesPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

const mostFrozenColumns = 5

interface LevelRow {
  id: string
  subRows: LevelRow[]
}

/** The deepest level of the rows, and the level they are open to: `undefined` when they are open unevenly. */
function readLevels(rows: LevelRow[], expanded: unknown) {
  const isOpen = (id: string) =>
    expanded === true || Boolean((expanded as Record<string, boolean>)[id])
  let deepest = 1
  // levels of the first closed row and the last open row
  let closed = Infinity
  let open = 0
  const walk = (level: number, list: LevelRow[]) => {
    deepest = Math.max(deepest, level)
    for (const row of list) {
      if (!row.subRows.length) continue
      if (isOpen(row.id)) open = Math.max(open, level)
      else closed = Math.min(closed, level)
      walk(level + 1, row.subRows)
    }
  }
  walk(1, rows)
  return { deepest, shown: open < closed ? open + 1 : undefined }
}

function openToLevel(rows: LevelRow[], level: number) {
  const expanded: Record<string, boolean> = {}
  const walk = (depth: number, list: LevelRow[]) => {
    if (depth >= level) return
    for (const row of list) {
      if (!row.subRows.length) continue
      expanded[row.id] = true
      walk(depth + 1, row.subRows)
    }
  }
  walk(1, rows)
  return expanded
}

const isFrozenByUser = (column: { getCanPin: () => boolean }) =>
  column.getCanPin() && !isFixedColumn(column)

function builtInItems(
  grid: AnyDataGrid,
  defaults: PropertyDefaults | null,
  chosen: DataGridProperties,
  levels: ReturnType<typeof readLevels> | undefined
): DataGridPropertyItem[] {
  const text = grid.getText()
  const { options, atoms } = grid
  const items: DataGridPropertyItem[] = []
  const set = (next: DataGridProperties) =>
    grid.setProperties((old) => ({ ...old, ...next }))

  const action = (
    id: string,
    label: string,
    onSelect: () => void,
    disabled = false
  ) =>
    items.push({
      kind: "action",
      section: "actions",
      id,
      label,
      onSelect,
      disabled,
    })
  const toggle = (
    section: string,
    id: keyof DataGridProperties,
    label: string,
    checked: boolean
  ) =>
    items.push({
      kind: "switch",
      section,
      id,
      label,
      checked,
      onCheckedChange: (next) => set({ [id]: next }),
    })
  const choice = <TValue extends string>(
    section: string,
    id: string,
    label: string,
    value: TValue,
    labels: [TValue, string][],
    onValueChange: (value: TValue) => void,
    disabled = false
  ) =>
    items.push({
      kind: "choice",
      section,
      id,
      label,
      value,
      options: labels.map(([value, label]) => ({ value, label })),
      onValueChange: (next) => onValueChange(next as TValue),
      disabled,
    })

  const server = grid.getIsServerRowModel()
  const pivoting = grid.getIsPivotMode()
  const leaves = grid.getAllLeafColumns()
  const grouping = atoms.grouping.get()

  if (
    grid.getIsRowGrouping() ||
    grid.getIsTreeData() ||
    grid.getHasDetailRows()
  ) {
    action("expandAll", text.propertyExpandAll, () =>
      grid.toggleAllRowsExpanded(true)
    )
    action("collapseAll", text.propertyCollapseAll, () =>
      grid.toggleAllRowsExpanded(false)
    )
  }
  const columnGroups = grid
    .getAllFlatColumns()
    .filter((column) => column.getCanCollapseGroup())
  if (columnGroups.length) {
    const collapse = (collapsed: boolean) => () => {
      // outer groups first: opening one lays out the groups inside it
      for (const group of columnGroups) group.toggleGroupCollapsed(collapsed)
    }
    action(
      "expandColumnGroups",
      text.propertyExpandColumnGroups,
      collapse(false),
      columnGroups.every((group) => !group.getIsGroupCollapsed())
    )
    action(
      "collapseColumnGroups",
      text.propertyCollapseColumnGroups,
      collapse(true),
      columnGroups.every((group) => group.getIsGroupCollapsed())
    )
  }
  const resizable = grid
    .getVisibleLeafColumns()
    .filter((column) => column.getCanResize())
  const getElement = defaults?.getElement
  if (getElement && resizable.length) {
    action("fitColumns", text.propertyFitColumns, () => {
      const element = getElement()
      if (element) fitColumnsToContent(element, resizable)
    })
  }
  if (leaves.some((column) => column.getCanSort())) {
    action(
      "clearSorting",
      text.propertyClearSorting,
      () => grid.setSorting([]),
      atoms.sorting.get().length === 0
    )
  }
  if (leaves.some((column) => column.getCanFilter())) {
    action(
      "clearFilters",
      text.propertyClearFilters,
      () => {
        grid.setColumnFilters([])
        grid.setAdvancedFilter(null)
        grid.setGlobalFilter("")
      },
      !hasCurrentFilters(getCurrentFilters(grid))
    )
  }
  const canGroup =
    !grid.getIsTreeData() && leaves.some((column) => column.getCanGroup())
  if (canGroup) {
    action(
      "clearGrouping",
      text.propertyClearGrouping,
      () => grid.setGrouping([]),
      grouping.length === 0
    )
  }
  action("resetColumns", text.propertyResetColumns, () => {
    grid.resetColumnOrder()
    grid.resetColumnSizing()
    grid.resetColumnPinning()
    grid.resetColumnVisibility()
  })
  action("resetGrid", text.propertyResetGrid, () => {
    grid.setGlobalFilter("")
    grid.applyView(null)
  })

  choice(
    "appearance",
    "density",
    text.propertyDensity,
    grid.getDensity(),
    [
      ["compact", text.propertyDensityCompact],
      ["normal", text.propertyDensityNormal],
      ["comfortable", text.propertyDensityComfortable],
    ],
    (density) => set({ density })
  )
  choice(
    "appearance",
    "fontSize",
    text.propertyFontSize,
    options.fontSize ?? "medium",
    [
      ["small", text.propertyFontSizeSmall],
      ["medium", text.propertyFontSizeMedium],
      ["large", text.propertyFontSizeLarge],
    ],
    (fontSize) => set({ fontSize })
  )
  if (defaults) {
    choice(
      "appearance",
      "striped",
      text.propertyStripes,
      (chosen.striped ?? defaults.striped) || "none",
      [
        ["none", text.propertyNone],
        ["rows", text.propertyStripesRows],
        ["columns", text.propertyStripesColumns],
      ],
      (striped) => set({ striped: striped === "none" ? false : striped })
    )
    toggle(
      "appearance",
      "bordered",
      text.propertyBorders,
      chosen.bordered ?? defaults.bordered ?? false
    )
  }
  toggle(
    "appearance",
    "highlightRow",
    text.propertyHighlightRow,
    options.highlightRow ?? false
  )
  toggle(
    "appearance",
    "wrapText",
    text.propertyWrapText,
    options.wrapText ?? false
  )
  toggle(
    "appearance",
    "fillWidth",
    text.propertyFillWidth,
    options.fillWidth ?? true
  )
  if (defaults) {
    toggle(
      "appearance",
      "animate",
      text.propertyAnimate,
      chosen.animate ?? defaults.animate ?? true
    )
  }

  if (leaves.some((column) => column.getCanConditionFilter())) {
    toggle(
      "show",
      "enableFilterRow",
      text.propertyFilterRow,
      options.enableFilterRow ?? false
    )
  }
  if (canGroup && defaults?.groupPanel !== undefined) {
    toggle(
      "show",
      "groupPanel",
      text.propertyGroupPanel,
      chosen.groupPanel ?? defaults.groupPanel
    )
  }
  if (defaults?.statusBar !== undefined) {
    toggle(
      "show",
      "statusBar",
      text.propertyStatusBar,
      chosen.statusBar ?? defaults.statusBar
    )
  }
  toggle(
    "show",
    "rowNumbers",
    text.propertyRowNumbers,
    options.rowNumbers ?? false
  )
  if (grid.getIsTreeData() || grid.getIsRowGrouping()) {
    toggle(
      "show",
      "stickyGroups",
      text.propertyStickyGroups,
      options.stickyGroups ?? true
    )
  }
  if (leaves.some((column) => column.getAggregationName())) {
    choice(
      "show",
      "grandTotalRow",
      text.propertyGrandTotal,
      grid.getGrandTotalRowPosition() ?? "none",
      [
        ["none", text.propertyNone],
        ["top", text.propertyGrandTotalTop],
        ["bottom", text.propertyGrandTotalBottom],
      ],
      (position) =>
        set({ grandTotalRow: position === "none" ? false : position })
    )
  }
  if (pivoting) {
    toggle(
      "show",
      "pivotTotals",
      text.propertyPivotTotals,
      options.pivotTotals ?? true
    )
  }

  if (levels && levels.deepest > 1) {
    const all = Array.from({ length: levels.deepest }, (_, i) => i + 1)
    choice(
      "rows",
      "levels",
      text.propertyLevels,
      String(levels.shown ?? "custom"),
      [
        ...(levels.shown === undefined
          ? [["custom", text.propertyLevelsCustom] as [string, string]]
          : []),
        ...all.map((level): [string, string] => [
          String(level),
          text.propertyLevel({ level }),
        ]),
      ],
      (level) => {
        if (level === "custom") return
        grid.setExpanded(
          openToLevel(grid.getPreExpandedRowModel().rows, Number(level))
        )
      }
    )
  }
  if (!server) {
    toggle(
      "rows",
      "enablePagination",
      text.propertyPagination,
      options.enablePagination ?? false
    )
  }
  if (grid.getIsClientPaging() || grid.getIsServerPaging()) {
    const { pageSize } = atoms.pagination.get()
    const number = new Intl.NumberFormat(grid.getLocale())
    const sizes = new Set([
      ...(defaults?.pageSizeOptions ?? defaultPageSizeOptions),
      pageSize,
    ])
    choice(
      "rows",
      "pageSize",
      text.propertyPageSize,
      String(pageSize),
      [...sizes]
        .sort((a, b) => a - b)
        .map((size) => [String(size), number.format(size)]),
      (size) => grid.setPageSize(Number(size))
    )
  }
  const shown = [
    ...grid.getStartVisibleLeafColumns(),
    ...grid.getCenterVisibleLeafColumns(),
  ].filter(isFrozenByUser)
  const most = Math.min(mostFrozenColumns, shown.length - 1)
  if (!pivoting && most > 0) {
    const frozen = shown.filter((column) => column.getIsPinned()).length
    const counts = Array.from(
      { length: Math.max(most, frozen) + 1 },
      (_, i) => i
    )
    choice(
      "rows",
      "frozenColumns",
      text.propertyFrozenColumns,
      String(frozen),
      counts.map((count) => [
        String(count),
        count ? String(count) : text.propertyNone,
      ]),
      (count) => {
        const start = shown.slice(0, Number(count)).map(({ id }) => id)
        grid.setColumnPinning((old) => ({
          start,
          end: old.end.filter((id) => !start.includes(id)),
        }))
      }
    )
  }
  if (options.enableRowSelection && !server) {
    choice(
      "rows",
      "rowSelectAllScope",
      text.propertySelectAll,
      grid.getRowSelectAllScope(),
      [
        ["filtered", text.propertySelectAllFiltered],
        ["all", text.propertySelectAllEvery],
      ],
      (rowSelectAllScope) => set({ rowSelectAllScope })
    )
  }

  const byRow = isRowNavigation(grid)
  const isEditing =
    atoms.editingRow.get() !== null || atoms.editingCell.get() !== null
  choice(
    "rows",
    "navigationMode",
    text.propertyNavigation,
    options.navigationMode ?? "cell",
    [
      ["cell", text.propertyNavigationCell],
      ["row", text.propertyNavigationRow],
    ],
    (navigationMode) => set({ navigationMode }),
    // going by row would drop the open edit
    isEditing
  )
  const editable =
    !byRow && leaves.some((column) => Boolean(column.columnDef.editable))
  if (editable) {
    choice(
      "editing",
      "editMode",
      text.propertyEditMode,
      options.editMode ?? "cell",
      [
        ["cell", text.propertyEditModeCell],
        ["row", text.propertyEditModeRow],
      ],
      (editMode) => set({ editMode }),
      isEditing
    )
  }
  if (!byRow) {
    choice(
      "editing",
      "enterDirection",
      text.propertyEnter,
      options.enterDirection ?? "row",
      [
        ["row", text.propertyEnterRow],
        ["column", text.propertyEnterColumn],
      ],
      (enterDirection) => set({ enterDirection })
    )
    choice(
      "editing",
      "enableColumnSelection",
      text.propertyHeaderClick,
      options.enableColumnSelection ? "select" : "sort",
      [
        ["sort", text.propertyHeaderClickSort],
        ["select", text.propertyHeaderClickSelect],
      ],
      (click) => set({ enableColumnSelection: click === "select" })
    )
  }
  if (editable) {
    items.push({
      kind: "switch",
      section: "editing",
      id: "editorIcons",
      label: text.propertyEditorIcons,
      checked: options.editorIcons === "always",
      onCheckedChange: (always) =>
        set({ editorIcons: always ? "always" : "editing" }),
    })
    toggle(
      "editing",
      "enableFillHandle",
      text.propertyFillHandle,
      options.enableFillHandle ?? false
    )
  }
  toggle(
    "editing",
    "copyHeaders",
    text.propertyCopyHeaders,
    options.copyHeaders ?? false
  )
  return items
}

/** The Properties panel: its items by section, and the button that drops the user's choices. */
export function usePropertiesPanel(grid: AnyDataGrid) {
  const context = useContext(PropertyDefaultsContext)
  const defaults = context?.grid === grid ? context : null
  const inherited = useContext(getInheritedLookContext())
  const properties = grid.getProperties()
  const inUse = { ...inherited, ...properties }
  const text = grid.getText()
  const { rows } = grid.getIsServerRowModel()
    ? { rows: [] }
    : grid.getPreExpandedRowModel()
  const expanded = grid.atoms.expanded.get()
  const levels = useMemo(() => readLevels(rows, expanded), [rows, expanded])
  const builtIn = builtInItems(grid, defaults, inUse, levels)
  const items =
    grid.options.propertyItems?.(builtIn, {
      properties: { ...defaultsOf(defaults), ...grid.options, ...inUse },
    }) ?? builtIn

  const headings: Record<string, string> = {
    actions: text.propertiesActions,
    appearance: text.propertiesAppearance,
    show: text.propertiesShow,
    rows: text.propertiesRows,
    editing: text.propertiesEditing,
  }
  const sections = new Map<string, DataGridPropertyItem[]>()
  for (const item of items) {
    const section = sections.get(item.section)
    if (section) section.push(item)
    else sections.set(item.section, [item])
  }
  return {
    sections: [...sections].map(([id, items]) => ({
      id,
      heading: Object.hasOwn(headings, id) ? headings[id]! : id,
      actions: items.filter((item) => item.kind === "action"),
      settings: items.filter((item) => item.kind !== "action"),
    })),
    reset: {
      label: text.propertiesReset,
      disabled: Object.keys(properties).length === 0,
      onClick: () => grid.resetProperties(),
    },
  }
}

const defaultsOf = (defaults: PropertyDefaults | null): DataGridProperties => ({
  striped: defaults?.striped,
  bordered: defaults?.bordered,
  animate: defaults?.animate,
  groupPanel: defaults?.groupPanel,
  statusBar: defaults?.statusBar,
})
