import {
  createContext,
  useContext,
  useEffect,
  type ComponentType,
  type CSSProperties,
  type FocusEvent,
  type MutableRefObject,
  type ReactNode,
} from "react"

import type { WranglerColumnType } from "@/shared/wrangler/table"
import type { DataWranglerInstance } from "@/shared/wrangler/use-data-wrangler"
import type { WranglerText } from "@/shared/wrangler/wrangler-text"

/** The parts around the grid that can be shown and hidden. */
export type WranglerPart = "panel" | "analysis" | "charts" | "code"

export interface WranglerLayout {
  /** Which parts the user wants to see. */
  parts: Readonly<Record<WranglerPart, boolean>>
  set: (part: WranglerPart, shown: boolean) => void
  toggle: (part: WranglerPart) => void
  /** The tools panel is open, or a form needs it. */
  showPanel: boolean
  /** The analysis is on and a column is chosen. */
  showAnalysis: boolean
  toggleAnalysis: () => void
}

/** What the app chooses about how the data looks. */
export interface WranglerLook {
  /** While true, the grid shows placeholder rows and the tools are hidden. Default false. */
  loading?: boolean
  /** Replaces the message shown when there are no columns. */
  emptyState?: ReactNode
  /** How many of the first columns stay in view when the grid scrolls sideways. Default 0. */
  frozenColumns?: number
  /** A style for a cell by its value, e.g. a background per status. Keep the function stable. */
  cellStyle?: (value: unknown, column: string) => CSSProperties | undefined
  /** The name of a column whose equal values share a group row. Only the grid shows groups; the data stays as it is. */
  groupBy?: string
}

export interface WranglerJsonViewProps {
  /** The JSON text to show. */
  value: string
  /** Names the view for assistive technology. */
  label: string
}

export interface WranglerContextValue {
  // in context, not props: React's dev build compares props deeply, and these hold every row
  wrangler: DataWranglerInstance
  text: WranglerText
  locale: string | undefined
  layout: WranglerLayout
  enableCellEditing: boolean
  /** Only for viewing: no operations, steps or edits. */
  readOnly: boolean
  look: WranglerLook
  jsonView: ComponentType<WranglerJsonViewProps> | undefined
  /** The opened object or list this shows; `undefined` for the data itself. */
  nestedValue: object | undefined
  /** What the breadcrumb calls the object or list in a cell. */
  nameCell: (column: string, row: number) => string
  /** The shown sheet or opened level, for new sheets and files. */
  sheetName: string
  /** The shown sheet's name, also inside an opened level. */
  rootName: string
  /** Start of the ids that tie the sheets' tabs to their content. */
  sheetTabsId: string
  /** The part of the wrangler that had focus last. */
  lastFocusedRef: MutableRefObject<HTMLElement | null>
}

export const WranglerContext = createContext<WranglerContextValue | null>(null)

export function useWrangler(): WranglerContextValue {
  const value = useContext(WranglerContext)
  if (!value) throw new Error("Data Wrangler parts go inside <DataWrangler>.")
  return value
}

/** Remembers what has focus; goes on the outermost element. */
export const trackFocus =
  ({ lastFocusedRef }: WranglerContextValue) =>
  ({ target, currentTarget }: FocusEvent<HTMLElement>) => {
    // popups outside the element return focus themselves
    if (currentTarget.contains(target)) {
      lastFocusedRef.current = target as HTMLElement
    }
  }

/** Moves focus to the grid when the focused button went away, so the keyboard stays inside. */
export function useKeptFocus(getHome: () => HTMLElement | null | undefined) {
  const { lastFocusedRef } = useWrangler()
  useEffect(() => {
    if (lastFocusedRef.current === null || lastFocusedRef.current.isConnected)
      return
    const home = getHome()
    // the level on top takes it
    if (home?.closest("[inert]")) return
    lastFocusedRef.current = null
    if (document.activeElement === document.body) home?.focus()
  })
}

export const formatNumber = (value: number, locale: string | undefined) =>
  new Intl.NumberFormat(
    locale,
    // never call a small number "0"
    value !== 0 && Math.abs(value) < 0.001
      ? { maximumSignificantDigits: 4 }
      : { maximumFractionDigits: 4 }
  ).format(value)

export const formatPercent = (
  part: number,
  whole: number,
  locale: string | undefined
) => {
  const share = whole ? part / whole : 0
  // never call a few missing values "0%"
  return share > 0 && share < 0.01
    ? `<${new Intl.NumberFormat(locale, { style: "percent" }).format(0.01)}`
    : new Intl.NumberFormat(locale, { style: "percent" }).format(share)
}

export const typeMark: Record<WranglerColumnType, string> = {
  text: "abc",
  number: "123",
  boolean: "T/F",
  date: "date",
}
