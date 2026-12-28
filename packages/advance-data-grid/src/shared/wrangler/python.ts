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

/** A column with each value as the text the grid shows. */
export const pyAsText = (name: string) =>
  `${pyColumn(name)}.map(as_text, na_action="ignore")`

/** Functions the generated code may call; `wranglerPandasCode` adds the ones it does. */
export const pyHelpers = {
  as_text: [
    "def as_text(value):",
    "    if isinstance(value, (dict, list)):",
    '        return json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str)',
    "    if isinstance(value, bool):",
    '        return "true" if value else "false"',
    "    if isinstance(value, float) and value.is_integer():",
    "        return str(int(value))",
    '    if hasattr(value, "isoformat"):',
    "        if value.microsecond:",
    '            return value.isoformat(timespec="milliseconds")',
    "        midnight = not (value.hour or value.minute or value.second)",
    '        return value.strftime("%Y-%m-%d" if midnight else "%Y-%m-%dT%H:%M:%S")',
    "    return str(value)",
  ],
  join_text: [
    "def join_text(values, separator):",
    "    kept = [value for value in values if isinstance(value, (dict, list)) or not pd.isna(value)]",
    "    return separator.join(as_text(value) for value in kept) if kept else None",
  ],
  // the mark keeps a list apart from a text that reads the same
  nested_key: [
    "def nested_key(value):",
    "    if isinstance(value, (dict, list)):",
    '        return "\\0" + json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str)',
    "    return value",
  ],
  nested_value: [
    "def nested_value(key):",
    '    if isinstance(key, str) and key.startswith("\\0"):',
    "        return json.loads(key[1:])",
    "    return key",
  ],
  set_cells: [
    "def set_cells(df, column, values):",
    "    cells = df[column].astype(object)",
    "    for row, value in values.items():",
    "        if row in cells.index:",
    "            cells.loc[row] = value",
    "    df[column] = cells.infer_objects()",
  ],
  // numbers, then dates, then text
  sort_key: [
    "def sort_key(value):",
    "    if isinstance(value, (dict, list)):",
    '        return (2, json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str))',
    "    if isinstance(value, (int, float)):",
    "        return (0, value)",
    '    return (1, value) if hasattr(value, "isoformat") else (2, value)',
  ],
}
