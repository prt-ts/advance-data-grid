import { dateText } from "@/shared/wrangler/table"

/** A Python literal. JSON escapes quotes, backslashes and line breaks the way Python reads them. */
export function py(value: unknown): string {
  if (value === null || value === undefined) return "None"
  if (typeof value === "boolean") return value ? "True" : "False"
  if (typeof value === "number") {
    return Number.isFinite(value)
      ? String(value)
      : `float("${value > 0 ? "inf" : "-inf"}")`
  }
  if (value instanceof Date) return `pd.Timestamp(${py(dateText(value, true))})`
  if (Array.isArray(value)) return `[${value.map(py).join(", ")}]`
  return JSON.stringify(String(value))
}

export const pyColumn = (name: string) => `df[${py(name)}]`
