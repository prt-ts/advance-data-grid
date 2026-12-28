import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import { downloadFile } from "@/headless/download-file"
import { getEditHistoryActionForKey } from "@/headless/edit-history-feature"
import { wranglerCsv, wranglerJson } from "@/shared/wrangler/csv"
import type { WranglerChange } from "@/shared/wrangler/diff"
import {
  useWranglerState,
  type DataWranglerInstance,
  type DataWranglerOptions,
  type WranglerSheetInfo,
  type WranglerSheetTable,
} from "@/shared/wrangler/use-data-wrangler"
import { toJson } from "@/shared/wrangler/table"
import {
  formatNumber,
  useWrangler,
  type WranglerContextValue,
  type WranglerJsonViewProps,
  type WranglerLayout,
  type WranglerLook,
  type WranglerPart,
} from "@/shared/wrangler/wrangler-context"
import {
  defaultWranglerText,
  type WranglerText,
} from "@/shared/wrangler/wrangler-text"

/** An entry of the menu beside the sheets' tabs. */
export interface WranglerSheetMenuItem {
  id: string
  label: string
  disabled?: boolean
  onSelect: () => void
}

export interface DataWranglerProps extends DataWranglerOptions, WranglerLook {
  /** Names the grid for assistive technology. */
  "aria-label": string
  className?: string
  style?: CSSProperties
  /** Formats counts and statistics. Values in cells show as they are. */
  locale?: string
  /** Translates the texts; missing keys stay English. */
  text?: Partial<WranglerText>
  /** File name of the CSV export; the other exports change its ending. */
  fileName?: string
  /** Adds an Excel export of every sheet, e.g. `downloadWranglerExcel` from the `/excel` entry. */
  excel?: (
    sheets: WranglerSheetTable[],
    options: { fileName: string }
  ) => unknown
  /** The panel with the data summary, the operations and the steps. Default true. */
  defaultPanelOpen?: boolean
  /** Whether clicking a column opens its analysis. Default true. */
  defaultAnalysisOpen?: boolean
  /** A small chart and statistics in every column header. Default false. */
  defaultChartsOpen?: boolean
  /** The generated pandas code. Default false. */
  defaultCodeOpen?: boolean
  /** Lets the user change values by editing, pasting and filling cells; each is a step. Default true. */
  enableCellEditing?: boolean
  /** Only for viewing: search, filters, the summary, the analysis, Raw JSON and exports, but no operations, steps or edits. Default false. */
  readOnly?: boolean
  /** Draws Raw JSON, e.g. `MonacoJsonView` from the `/monaco` entry; plain text when omitted. */
  jsonView?: ComponentType<WranglerJsonViewProps>
  /** Your own actions for a sheet, in a menu beside the tabs and on right-click. */
  sheetMenuItems?: (
    sheet: WranglerSheetInfo,
    wrangler: DataWranglerInstance
  ) => WranglerSheetMenuItem[]
  /** Extra controls in the toolbar, e.g. a save button that reads `wranglerRecords(wrangler.table)`. */
  actions?: (wrangler: DataWranglerInstance) => ReactNode
}

export type WranglerWorkspaceOptions = Omit<
  DataWranglerProps,
  | "aria-label"
  | "className"
  | "style"
  | "actions"
  | "fileName"
  | "excel"
  | "sheetMenuItems"
>

/** Which parts are shown around the grid of `wrangler`. */
export function useWranglerLayout(
  wrangler: DataWranglerInstance,
  parts: WranglerLayout["parts"],
  set: WranglerLayout["set"],
  loading = false
): WranglerLayout {
  const { columns } = wrangler.view
  const showAnalysis =
    !loading &&
    parts.analysis &&
    columns.some((column) => column.name === wrangler.selectedColumn)
  return {
    parts,
    set,
    toggle: (part) => set(part, !parts[part]),
    // a form needs the panel, e.g. when it was opened from a column's menu
    showPanel: !loading && (parts.panel || wrangler.draft !== undefined),
    showAnalysis,
    toggleAnalysis: () => {
      set("analysis", !showAnalysis)
      const known = columns.some(({ name }) => name === wrangler.selectedColumn)
      if (!showAnalysis && !known && columns[0]) {
        wrangler.selectColumn(columns[0].name)
      }
    },
  }
}

/** The state of `<DataWrangler>`: its context, and which parts are shown. */
export function useWranglerWorkspace({
  locale,
  text: textProp,
  defaultPanelOpen = true,
  defaultAnalysisOpen = true,
  defaultChartsOpen = false,
  defaultCodeOpen = false,
  enableCellEditing = true,
  readOnly = false,
  jsonView,
  loading = false,
  emptyState,
  frozenColumns,
  cellStyle,
  groupBy,
  ...options
}: WranglerWorkspaceOptions): WranglerContextValue {
  // there is no form to finish or leave an operation with
  const wrangler = useWranglerState(options, !readOnly)
  const [parts, setParts] = useState<WranglerLayout["parts"]>({
    panel: defaultPanelOpen,
    analysis: defaultAnalysisOpen,
    charts: defaultChartsOpen,
    code: defaultCodeOpen,
  })
  const text: WranglerText = useMemo(
    () => ({ ...defaultWranglerText, ...textProp }),
    [textProp]
  )
  const set = (part: WranglerPart, shown: boolean) =>
    setParts((old) => ({ ...old, [part]: shown }))
  const layout = useWranglerLayout(wrangler, parts, set, loading)
  const nameCell = useCallback(
    (column: string, row: number) =>
      text.nestedRow({ column, row: formatNumber(row + 1, locale) }),
    [text, locale]
  )
  const active = wrangler.sheets.find(
    (sheet) => sheet.id === wrangler.activeSheetId
  )
  const lastFocusedRef = useRef<HTMLElement | null>(null)
  const sheetTabsId = useId()
  return {
    wrangler,
    text,
    locale,
    enableCellEditing: enableCellEditing && !readOnly,
    readOnly,
    look: { loading, emptyState, frozenColumns, cellStyle, groupBy },
    jsonView,
    nestedValue: undefined,
    nameCell,
    lastFocusedRef,
    sheetTabsId,
    sheetName: active?.name || text.mainSheet,
    rootName: active?.name || text.mainSheet,
    layout,
  }
}

// these undo their own typing
export const textFields =
  "input:not([type=checkbox], [type=radio]), textarea, [contenteditable=true]"

/** The grid's undo and redo keys, for Cleaning Steps; goes on the element around every part that changes them. */
export const undoStepOnKey =
  ({ wrangler, readOnly }: WranglerContextValue) =>
  (event: KeyboardEvent<HTMLElement>) => {
    if (readOnly) return
    const target = event.target as HTMLElement
    // popups outside the element have keys of their own
    if (!event.currentTarget.contains(target) || target.closest(textFields)) {
      return
    }
    const action = getEditHistoryActionForKey(event)
    if (!action) return
    event.preventDefault()
    wrangler[action]()
  }

/** The switches of the View menu. */
export function useViewSwitches() {
  const { text, layout, readOnly } = useWrangler()
  const labels: Partial<Record<WranglerPart, string>> = {
    panel: readOnly ? text.summary : text.panel,
    analysis: text.analysisOnClick,
    charts: text.columnCharts,
    ...(readOnly ? undefined : { code: text.code }),
  }
  return (Object.keys(labels) as WranglerPart[]).map((part) => ({
    part,
    label: labels[part]!,
    checked: layout.parts[part],
    toggle: () => layout.toggle(part),
  }))
}

/** The files the data can be saved as. */
export function useWranglerExports({
  fileName = "cleaned.csv",
  excel,
}: Pick<DataWranglerProps, "fileName" | "excel">) {
  const { wrangler, text, sheetName, nestedValue } = useWrangler()
  const baseName = fileName.replace(/\.[^.]+$/, "")
  const named = wrangler.sheets.length > 1 || nestedValue !== undefined
  const save = (ending: string, type: string, content: string) =>
    downloadFile(
      new Blob([content], { type: `${type};charset=utf-8` }),
      // characters a file name can't have
      `${baseName}${named ? ` - ${sheetName.replace(/[\\/:*?"<>|]/g, "_")}` : ""}.${ending}`
    )
  return [
    {
      label: text.exportCsv,
      run: () =>
        save("csv", "text/csv", `\uFEFF${wranglerCsv(wrangler.table)}`),
    },
    {
      label: text.exportJson,
      run: () =>
        save(
          "json",
          "application/json",
          nestedValue ? toJson(nestedValue, 2) : wranglerJson(wrangler.table)
        ),
    },
    // the workbook holds the sheets, not what is opened inside one
    ...(excel && !nestedValue
      ? [
          {
            label: text.exportExcel,
            run: () => {
              const sheets = wrangler.getSheetTables().map((sheet) => ({
                ...sheet,
                name: sheet.name || text.mainSheet,
              }))
              void excel(sheets, { fileName: `${baseName}.xlsx` })
            },
          },
        ]
      : []),
  ]
}

const plainJsonRows = 500
// an editor draws only the lines in view
const editorJsonRows = 10_000

/** The first rows of the shown data as JSON. */
export function useWranglerJson() {
  const { wrangler, text, locale, nestedValue, jsonView } = useWrangler()
  const { viewedTable: table } = wrangler
  const jsonRows = jsonView ? editorJsonRows : plainJsonRows
  // an opened value as it is, not as the table made from it
  const write = (limit?: number) =>
    !nestedValue
      ? wranglerJson(table, { limit })
      : toJson(
          Array.isArray(nestedValue)
            ? nestedValue.slice(0, limit)
            : nestedValue,
          2
        )
  const json = useMemo(
    () => write(jsonRows),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- what `write` reads
    [table, nestedValue, jsonRows]
  )
  const total = Array.isArray(nestedValue)
    ? nestedValue.length
    : nestedValue
      ? 0
      : table.rowIds.length
  return {
    json,
    View: jsonView,
    label: text.json,
    note:
      total > jsonRows
        ? text.jsonRows({
            shown: formatNumber(jsonRows, locale),
            total: formatNumber(total, locale),
          })
        : undefined,
    ...useCopy(() => write(), nestedValue ?? table, text.copyJson),
  }
}

/** What the grid shows now, and what the shown step or preview changes. */
export function useViewStatus() {
  const { wrangler, text, locale, look } = useWrangler()
  const { view, viewing, draft, table } = wrangler
  const show = (count: number) => ({
    count,
    label: formatNumber(count, locale),
  })
  const viewed = wrangler.results.find(
    ({ step }) => step.id === wrangler.viewedStepId
  )
  const title =
    viewing === "preview"
      ? text.preview({ operation: draft!.operation.label })
      : viewing === "original"
        ? text.viewingOriginal
        : viewing === "step"
          ? text.viewingStep({
              step: viewed!.operation!.describe(viewed!.step.params),
            })
          : text.shape({
              rows: show(table.rowIds.length),
              columns: show(table.columns.length),
            })
  const count = (change: WranglerChange) =>
    view.columns.filter((column) => column.change === change).length
  const changes = view.replaced
    ? [text.rowsReplaced(show(view.rows.length))]
    : [
        view.removedRows && text.rowsRemoved(show(view.removedRows)),
        count("added") && text.columnsAdded(show(count("added"))),
        count("removed") && text.columnsRemoved(show(count("removed"))),
        count("changed") && text.columnsChanged(show(count("changed"))),
      ].filter(Boolean)
  const compares = viewing === "step" || (viewing === "preview" && draft!.ready)
  if (look.loading) return { title: text.loadingData }
  return {
    title,
    backToLatest:
      viewing === "step" || viewing === "original"
        ? () => wrangler.viewStep(null)
        : undefined,
    changes: compares
      ? changes.length
        ? changes.join(", ")
        : text.noChanges
      : undefined,
  }
}

/** A copy button's label, which says whether `source` was copied. */
function useCopy(getContent: () => string, source: unknown, label: string) {
  const { text } = useWrangler()
  const [copied, setCopied] = useState<{ source: unknown; ok: boolean }>()
  return {
    copy: async () => {
      let ok = true
      try {
        await navigator.clipboard.writeText(getContent())
      } catch {
        ok = false
      }
      setCopied({ source, ok })
    },
    copyLabel:
      copied?.source !== source
        ? label
        : copied!.ok
          ? text.codeCopied
          : text.copyFailed,
  }
}

/** The generated code, and a button that copies it. */
export function useWranglerCode() {
  const { wrangler, text } = useWrangler()
  const { code } = wrangler
  return { code, label: text.code, ...useCopy(() => code, code, text.copyCode) }
}

/** The ids that tie tabs to the one panel they share. */
const tabIds = (id: string, tab: string | number, selected: boolean) => ({
  id: `${id}-tab-${tab}`,
  "aria-controls": selected ? `${id}-panel` : undefined,
})

const panelIds = (id: string, tab: string | number) => ({
  role: "tabpanel",
  id: `${id}-panel`,
  "aria-labelledby": `${id}-tab-${tab}`,
})

/** The Grid and Raw JSON tabs. */
export function useViewTabs() {
  const id = useId()
  const [tab, setTab] = useState("grid")
  return {
    tab,
    select: (value: unknown) => setTab(String(value)),
    showsGrid: tab === "grid",
    getTabProps: (value: string) => ({
      value,
      ...tabIds(id, value, value === tab),
    }),
    panelProps: panelIds(id, tab),
  }
}

/** What makes an element the panel of the sheets' tabs, once there are several. */
export function getSheetPanelProps({
  wrangler,
  sheetTabsId,
}: WranglerContextValue) {
  const { sheets, activeSheetId } = wrangler
  if (sheets.length < 2) return undefined
  return panelIds(
    sheetTabsId,
    sheets.findIndex(({ id }) => id === activeSheetId)
  )
}

/** The tabs of the sheets, once there are several, and what can be done with the shown one. */
export function useSheetTabs(
  getMenuItems: DataWranglerProps["sheetMenuItems"]
) {
  const { wrangler, text, locale, sheetTabsId, readOnly } = useWrangler()
  const { sheets, activeSheetId, selectSheet, removeSheet } = wrangler
  const active = sheets.find((sheet) => sheet.id === activeSheetId)
  const [menuOpen, setMenuOpen] = useState(false)
  const items = active ? (getMenuItems?.(active, wrangler) ?? []) : []
  return {
    menu: items.length
      ? {
          label: text.sheetActions({ sheet: active!.name || text.mainSheet }),
          items,
          open: menuOpen,
          setOpen: setMenuOpen,
        }
      : undefined,
    label: text.sheets,
    active: activeSheetId,
    select: selectSheet,
    tabs:
      sheets.length > 1
        ? sheets.map((sheet, index) => {
            const { id, name, rowCount, changed } = sheet
            const label = name || text.mainSheet
            const count = formatNumber(rowCount, locale)
            return {
              name: label,
              count,
              changed,
              props: {
                value: id,
                // describes the tab: the count and the dot are hidden from its name
                title: text.sheetDetails({
                  rows: { count: rowCount, label: count },
                  changed,
                }),
                ...tabIds(sheetTabsId, index, id === activeSheetId),
                onContextMenu: (event: MouseEvent<HTMLElement>) => {
                  if (!getMenuItems?.(sheet, wrangler).length) return
                  event.preventDefault()
                  selectSheet(id)
                  setMenuOpen(true)
                },
              },
            }
          })
        : [],
    // beside the tabs, as a tab list holds only tabs
    removal:
      active?.removable && !readOnly
        ? {
            label: text.removeSheet({ sheet: active.name || text.mainSheet }),
            remove: () => removeSheet(active.id),
          }
        : undefined,
  }
}
