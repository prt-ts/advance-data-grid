import {
  createContext,
  useContext,
  useEffect,
  type FocusEvent,
  type MutableRefObject,
} from "react"

import type { WranglerColumnType } from "@/shared/wrangler/table"
import type { DataWranglerInstance } from "@/shared/wrangler/use-data-wrangler"
import type { WranglerText } from "@/shared/wrangler/wrangler-text"

/** The parts around the grid that can be shown and hidden. */
export type WranglerPart = "panel" | "analysis" | "charts" | "code"

export interface WranglerLayout {
  /** Which parts the user wants to see. */
  parts: Readonly<Record<WranglerPart, boolean>>
  toggle: (part: WranglerPart) => void
  /** The tools panel is open, or a form needs it. */
  showPanel: boolean
  /** The analysis is on and a column is chosen. */
  showAnalysis: boolean
  toggleAnalysis: () => void
}

export interface WranglerContextValue {
  // in context, not props: React's dev build compares props deeply, and these hold every row
  wrangler: DataWranglerInstance
  text: WranglerText
  locale: string | undefined
  layout: WranglerLayout
  enableCellEditing: boolean
  /** The shown sheet's name, for new sheets and files. */
  sheetName: string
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
    lastFocusedRef.current = null
    if (document.activeElement === document.body) getHome()?.focus()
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
