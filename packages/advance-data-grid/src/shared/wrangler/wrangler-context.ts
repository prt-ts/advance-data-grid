import { createContext, useContext } from "react"

import type { WranglerColumnType } from "@/shared/wrangler/table"
import type { DataWranglerInstance } from "@/shared/wrangler/use-data-wrangler"
import type { WranglerText } from "@/shared/wrangler/wrangler-text"

export interface WranglerContextValue {
  // in context, not props: React's dev build compares props deeply, and these hold every row
  wrangler: DataWranglerInstance
  text: WranglerText
  locale: string | undefined
}

export const WranglerContext = createContext<WranglerContextValue | null>(null)

export function useWrangler(): WranglerContextValue {
  const value = useContext(WranglerContext)
  if (!value) throw new Error("Data Wrangler parts go inside <DataWrangler>.")
  return value
}

export const formatNumber = (value: number, locale: string | undefined) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(value)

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
