import { columnNames } from "@/shared/wrangler/csv"
import { profileWranglerColumn } from "@/shared/wrangler/profile"
import { py, pyAsText, pyColumn } from "@/shared/wrangler/python"
import {
  addColumns,
  compareValues,
  convertValue,
  createWranglerTable,
  dateText,
  falseWords,
  getColumn,
  isMixed,
  isNested,
  parseOperand,
  replaceColumn,
  rowKeys,
  takeRows,
  trueWords,
  valueKey,
  valueText,
  WranglerError,
  type WranglerColumn,
  type WranglerColumnType,
  type WranglerRecord,
  type WranglerTable,
} from "@/shared/wrangler/table"

export type WranglerParams = Record<string, unknown>

export interface WranglerOption {
  value: string
  label: string
}

export interface WranglerAggregation {
  column: string
  function: string
}

interface ParamBase {
  name: string
  label: string
  /** Leaving it empty is fine. */
  optional?: boolean
  /** Hides the field while it doesn't apply. */
  visible?: (params: WranglerParams, table: WranglerTable) => boolean
}

/** One field of an operation's form. */
export type WranglerParam = ParamBase &
  (
    | {
        kind: "column" | "columns"
        /** Only columns of these types can be chosen. */
        types?: readonly WranglerColumnType[]
        /** Only columns with an object or a list in them can be chosen. */
        holds?: "object" | "list"
      }
    | { kind: "text"; default?: string; placeholder?: string }
    /** Text the user types to match a column's values; the input suits that column's type. */
    | { kind: "value"; column: string }
    | { kind: "number"; default?: number; min?: number; max?: number }
    | { kind: "boolean"; default?: boolean }
    | {
        kind: "select"
        options:
          | readonly WranglerOption[]
          | ((
              params: WranglerParams,
              table: WranglerTable
            ) => readonly WranglerOption[])
      }
    | { kind: "aggregations" }
  )

/** Something the user can do to the data. Register your own through the `operations` prop. */
export interface WranglerOperation {
  id: string
  label: string
  category: string
  description: string
  params: readonly WranglerParam[]
  /** Returns the new table; throw a `WranglerError` to show a message. Don't change the table you get. */
  apply: (table: WranglerTable, params: WranglerParams) => WranglerTable
  /** One line for the list of steps. */
  describe: (params: WranglerParams) => string
  /** Lines of pandas code that change the data frame `df`. */
  toPandas: (params: WranglerParams, table: WranglerTable) => string[]
  /** Works on what is selected in the grid, so it isn't offered in the lists and its steps can't be edited. */
  fromSelection?: boolean
}

const text = (params: WranglerParams, name: string) =>
  String(params[name] ?? "")
const list = (params: WranglerParams, name: string) =>
  (params[name] as string[] | undefined) ?? []
const quoted = (names: readonly string[]) =>
  names.map((name) => `"${name}"`).join(", ")
const number = (params: WranglerParams, name: string) => {
  const value = Number(params[name])
  if (params[name] === "" || !Number.isFinite(value)) {
    throw new WranglerError("Enter a number.")
  }
  return value
}

const newName: WranglerParam = {
  kind: "text",
  name: "newName",
  label: "New column name",
}

function rowIndexes(
  table: WranglerTable,
  keep: (index: number) => boolean
): number[] {
  const kept: number[] = []
  for (let index = 0; index < table.rowIds.length; index++) {
    if (keep(index)) kept.push(index)
  }
  return kept
}

function mapColumns(
  table: WranglerTable,
  names: readonly string[],
  change: (value: never) => unknown
): WranglerTable {
  return names.reduce(
    (result, name) =>
      replaceColumn(result, name, {
        values: getColumn(table, name).values.map((value) =>
          value === null ? null : change(value as never)
        ),
      }),
    table
  )
}

/** A value of a text column as text, since it may be of another type. */
const asText = (value: unknown) => valueText(value, true)

function requireType(
  column: WranglerColumn,
  ...types: WranglerColumnType[]
): WranglerColumn {
  if (!types.includes(column.type)) {
    throw new WranglerError(
      `"${column.name}" is a ${column.type} column; this needs ${types.join(" or ")}.`
    )
  }
  return column
}

// Sort and filter

const directions: WranglerOption[] = [
  { value: "ascending", label: "Ascending" },
  { value: "descending", label: "Descending" },
]

/** The columns among these that hold objects or lists, which pandas can't compare. */
const nestedColumns = (columns: readonly WranglerColumn[]) =>
  columns.filter(({ values }) => values.some(isNested))

/** Swaps a column's objects and lists for keys that pandas can compare, or back with `nested_value`. */
const pyMap = (target: string, helper: "nested_key" | "nested_value") =>
  `${target} = ${target}.map(${helper}, na_action="ignore")`

/** `sort_values`' `key` for the mixed columns among these; empty without one. */
function pySortKey(table: WranglerTable, names: readonly string[]) {
  const mixed = names.filter((name) => isMixed(getColumn(table, name)))
  return mixed.length
    ? `, key=lambda column: column.map(sort_key, na_action="ignore") if column.name in ${py(mixed)} else column`
    : ""
}

const sort: WranglerOperation = {
  id: "sort",
  label: "Sort",
  category: "Sort and filter",
  description: "Order the rows by one or two columns. Missing values go last.",
  params: [
    { kind: "column", name: "column", label: "Column" },
    { kind: "select", name: "direction", label: "Order", options: directions },
    { kind: "column", name: "thenBy", label: "Then by", optional: true },
    {
      kind: "select",
      name: "thenDirection",
      label: "Then order",
      options: directions,
      visible: (params) => !!params.thenBy,
    },
  ],
  apply(table, params) {
    const keys = sortKeys(params).map((key) => ({
      ...key,
      values: getColumn(table, key.column).values,
    }))
    const indexes = table.rowIds.map((_, index) => index)
    indexes.sort((a, b) => {
      for (const { values, descending } of keys) {
        const order = compareValues(values[a], values[b], descending)
        if (order) return order
      }
      return 0
    })
    return takeRows(table, indexes)
  },
  describe: (params) =>
    `Sort by ${sortKeys(params)
      .map(
        (key) =>
          `"${key.column}" ${key.descending ? "descending" : "ascending"}`
      )
      .join(", then ")}`,
  toPandas(params, table) {
    const keys = sortKeys(params)
    const key = pySortKey(
      table,
      keys.map((key) => key.column)
    )
    return [
      `df = df.sort_values(by=${py(keys.map((key) => key.column))}, ascending=${py(keys.map((key) => !key.descending))}, kind="stable"${key})`,
    ]
  },
}

function sortKeys(params: WranglerParams) {
  const keys = [
    {
      column: text(params, "column"),
      descending: params.direction === "descending",
    },
  ]
  const thenBy = text(params, "thenBy")
  if (thenBy && thenBy !== keys[0]!.column) {
    keys.push({
      column: thenBy,
      descending: params.thenDirection === "descending",
    })
  }
  return keys
}

const conditionLabels = {
  equals: "Equals",
  notEquals: "Doesn't equal",
  contains: "Contains",
  notContains: "Doesn't contain",
  startsWith: "Starts with",
  endsWith: "Ends with",
  lessThan: "Less than",
  atMost: "Less than or equal",
  greaterThan: "Greater than",
  atLeast: "Greater than or equal",
  missing: "Is missing",
  notMissing: "Is not missing",
}
type Condition = keyof typeof conditionLabels

const conditionsFor = (type: WranglerColumnType | undefined): Condition[] => [
  "equals",
  "notEquals",
  ...((type === "text"
    ? ["contains", "notContains", "startsWith", "endsWith"]
    : type === "boolean"
      ? []
      : ["lessThan", "atMost", "greaterThan", "atLeast"]) as Condition[]),
  "missing",
  "notMissing",
]

const textConditions = ["contains", "notContains", "startsWith", "endsWith"]
const needsValue = (params: WranglerParams) =>
  params.condition !== "missing" && params.condition !== "notMissing"

/** A condition on one value; a text column is compared by each value's text. */
function filterTest(
  column: WranglerColumn,
  params: WranglerParams
): (value: unknown) => boolean {
  const condition = params.condition as Condition
  if (!conditionsFor(column.type).includes(condition)) {
    throw new WranglerError(`Choose a condition for "${column.name}".`)
  }
  if (condition === "missing") return (value) => value === null
  if (condition === "notMissing") return (value) => value !== null
  const test = valueTest(column, params)
  return column.type === "text"
    ? (value) => test(value === null ? null : asText(value))
    : test
}

function valueTest(
  column: WranglerColumn,
  params: WranglerParams
): (value: unknown) => boolean {
  const condition = params.condition as Condition
  const operand = parseOperand(params.value, column.type)
  if (textConditions.includes(condition)) {
    const fold = (value: unknown) =>
      params.matchCase ? String(value) : String(value).toLowerCase()
    const needle = fold(operand)
    switch (condition) {
      case "contains":
        return (value) => value !== null && fold(value).includes(needle)
      case "notContains":
        return (value) => value === null || !fold(value).includes(needle)
      case "startsWith":
        return (value) => value !== null && fold(value).startsWith(needle)
      default:
        return (value) => value !== null && fold(value).endsWith(needle)
    }
  }
  const key = valueKey(operand)
  if (condition === "equals") return (value) => valueKey(value) === key
  if (condition === "notEquals") return (value) => valueKey(value) !== key
  return (value) => {
    if (value === null) return false
    const order = compareValues(value, operand)
    if (condition === "lessThan") return order < 0
    if (condition === "atMost") return order <= 0
    return condition === "greaterThan" ? order > 0 : order >= 0
  }
}

function filterMask(column: WranglerColumn, params: WranglerParams): string {
  const condition = params.condition as Condition
  if (condition === "missing") return `${pyColumn(column.name)}.isna()`
  if (condition === "notMissing") return `${pyColumn(column.name)}.notna()`
  const target = isMixed(column) ? pyAsText(column.name) : pyColumn(column.name)
  const operand = parseOperand(params.value, column.type)
  if (textConditions.includes(condition)) {
    const folded = params.matchCase ? target : `${target}.str.lower()`
    const needle = py(
      params.matchCase ? operand : String(operand).toLowerCase()
    )
    if (condition === "startsWith" || condition === "endsWith") {
      return `${folded}.str.${condition.toLowerCase()}(${needle}, na=False)`
    }
    return `${condition === "notContains" ? "~" : ""}${folded}.str.contains(${needle}, regex=False, na=False)`
  }
  const symbols: Partial<Record<Condition, string>> = {
    equals: "==",
    notEquals: "!=",
    lessThan: "<",
    atMost: "<=",
    greaterThan: ">",
    atLeast: ">=",
  }
  return `${target} ${symbols[condition]} ${py(operand)}`
}

const filter: WranglerOperation = {
  id: "filter",
  label: "Filter",
  category: "Sort and filter",
  description: "Keep the rows that meet a condition.",
  params: [
    { kind: "column", name: "column", label: "Column" },
    {
      kind: "select",
      name: "condition",
      label: "Condition",
      options: (params, table) =>
        conditionsFor(
          table.columns.find((column) => column.name === params.column)?.type
        ).map((value) => ({ value, label: conditionLabels[value] })),
    },
    {
      kind: "value",
      name: "value",
      label: "Value",
      column: "column",
      visible: needsValue,
    },
    {
      kind: "boolean",
      name: "matchCase",
      label: "Match case",
      visible: (params) => textConditions.includes(text(params, "condition")),
    },
  ],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    const test = filterTest(column, params)
    return takeRows(
      table,
      rowIndexes(table, (index) => test(column.values[index]))
    )
  },
  describe: (params) =>
    `Keep rows where "${text(params, "column")}" ${(
      conditionLabels[params.condition as Condition] ?? ""
    ).toLowerCase()}${needsValue(params) ? ` "${text(params, "value")}"` : ""}`,
  toPandas(params, table) {
    const column = getColumn(table, text(params, "column"))
    return [`df = df[${filterMask(column, params)}].copy()`]
  },
}

// Objects and lists

const isRecord = (value: unknown): value is WranglerRecord =>
  isNested(value) && !Array.isArray(value)

const expandLimit = 500

const expandObject: WranglerOperation = {
  id: "expandObject",
  label: "Expand object into columns",
  category: "Objects and lists",
  description: "Replace a column of objects with one column for each field.",
  params: [
    { kind: "column", name: "column", label: "Column", holds: "object" },
  ],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    const added = objectColumns(column)
    const others = new Set(
      table.columns
        .map(({ name }) => name)
        .filter((name) => name !== column.name)
    )
    const taken = added.find(({ name }) => others.has(name))
    if (taken) {
      throw new WranglerError(`There is already a column "${taken.name}".`)
    }
    return {
      ...table,
      columns: table.columns.flatMap((item) =>
        item === column ? added : [item]
      ),
    }
  },
  describe: (params) => `Expand "${text(params, "column")}" into columns`,
  toPandas(params, table) {
    const column = getColumn(table, text(params, "column"))
    const target = pyColumn(column.name)
    const names = objectColumns(column).map(({ name }) => name)
    return [
      `fields = pd.DataFrame([value if isinstance(value, dict) else {} for value in ${target}], index=df.index)`,
      `fields = fields.add_prefix(${py(`${column.name}.`)})[${py(names)}]`,
      `at = df.columns.get_loc(${py(column.name)})`,
      "df = pd.concat([df.iloc[:, :at], fields, df.iloc[:, at + 1:]], axis=1)",
    ]
  },
}

/** One column per field, in the order they are first seen. */
function objectColumns({ name, values }: WranglerColumn): WranglerColumn[] {
  // anything else would be lost
  if (values.some((value) => value !== null && !isRecord(value))) {
    throw new WranglerError(`"${name}" also holds values that aren't objects.`)
  }
  const rows = values.map((value) => (value ?? {}) as WranglerRecord)
  const fields = new Set(rows.flatMap(Object.keys))
  if (!fields.size) throw new WranglerError(`"${name}" holds no fields.`)
  // before the columns are made: many rows times many fields fill the memory
  if (fields.size > expandLimit) {
    throw new WranglerError(
      `"${name}" has ${fields.size} different fields; the limit is ${expandLimit}.`
    )
  }
  const { columns } = createWranglerTable(rows)
  return columns.map((column) => ({
    ...column,
    name: `${name}.${column.name}`,
  }))
}

const listToRows: WranglerOperation = {
  id: "listToRows",
  label: "Turn list into rows",
  category: "Objects and lists",
  description:
    "Give every item of a list a row of its own, and repeat the other columns.",
  params: [{ kind: "column", name: "column", label: "Column", holds: "list" }],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    if (!column.values.some(Array.isArray)) {
      throw new WranglerError(`"${column.name}" holds no lists.`)
    }
    const indexes: number[] = []
    const items: unknown[] = []
    column.values.forEach((value, index) => {
      // a row with an empty list stays, without a value
      const list = Array.isArray(value)
        ? value.length
          ? value
          : [null]
        : [value]
      for (const item of list) {
        indexes.push(index)
        items.push(item)
      }
    })
    const [exploded] = createWranglerTable(
      items.map((item) => ({ item })),
      [{ name: "item" }]
    ).columns
    return replaceColumn(
      {
        ...takeRows(table, indexes),
        rowIds: indexes.map((_, id) => id),
        rowSet: {},
      },
      column.name,
      { type: exploded!.type, values: exploded!.values }
    )
  },
  describe: (params) =>
    `Turn the lists in "${text(params, "column")}" into rows`,
  toPandas(params) {
    const name = text(params, "column")
    const target = pyColumn(name)
    return [
      `df = df.explode(${py(name)}, ignore_index=True)`,
      // pandas would make a column without any value a number column
      `${target} = ${target}.infer_objects() if ${target}.notna().any() else ${target}.astype(object)`,
    ]
  },
}

// Schema

/** The operation behind "Remove rows"; `rows` holds row ids, which are the data frame's index. */
const dropRows: WranglerOperation = {
  id: "dropRows",
  label: "Remove rows",
  category: "Sort and filter",
  description: "Remove the selected rows.",
  fromSelection: true,
  params: [],
  apply(table, params) {
    const dropped = new Set(params.rows as number[] | undefined)
    return takeRows(
      table,
      rowIndexes(table, (index) => !dropped.has(table.rowIds[index]!))
    )
  },
  describe(params) {
    const { length } = list(params, "rows")
    return `Remove ${length} selected ${length === 1 ? "row" : "rows"}`
  },
  toPandas: (params) => [
    `df = df.drop(index=[${list(params, "rows").join(", ")}], errors="ignore")`,
  ],
}

/** One changed cell of an `editCells` step; `was` only serves its description. */
export interface EditedCell {
  row: number
  column: string
  value: unknown
  was?: unknown
}

/** A cell value as a step holds it: plain JSON. */
export const stepValue = (value: unknown) =>
  value instanceof Date ? dateText(value, true) : (value ?? null)

const editedCells = (params: WranglerParams) =>
  (params.cells as EditedCell[] | undefined) ?? []

/** The new values of each column, by row id. */
function editsByColumn(params: WranglerParams) {
  const columns = new Map<string, Map<number, unknown>>()
  for (const { row, column, value } of editedCells(params)) {
    let values = columns.get(column)
    if (!values) columns.set(column, (values = new Map()))
    values.set(row, value)
  }
  return columns
}

/** The value an edit puts in place of `old`. */
function editedValue(column: WranglerColumn, old: unknown, value: unknown) {
  if (value === null) return null
  if (column.type !== "text") return parseOperand(value, column.type)
  // a mixed column's cell keeps its type when the new text reads as it
  const type =
    typeof old === "number"
      ? "number"
      : typeof old === "boolean"
        ? "boolean"
        : old instanceof Date
          ? "date"
          : undefined
  return (type && convertValue(value, type)) ?? value
}

const shownValue = (value: unknown) =>
  value === null || value === undefined ? "missing" : `"${String(value)}"`

/** The operation behind editing in the grid; rows are found by id, so earlier steps may move them. */
const editCells: WranglerOperation = {
  id: "editCells",
  label: "Edit cells",
  category: "Find and replace",
  description: "Change the values typed into cells.",
  fromSelection: true,
  params: [],
  apply(table, params) {
    return [...editsByColumn(params)].reduce((result, [name, edits]) => {
      const column = getColumn(table, name)
      return replaceColumn(result, name, {
        values: column.values.map((old, index) => {
          const id = table.rowIds[index]!
          return edits.has(id) ? editedValue(column, old, edits.get(id)) : old
        }),
      })
    }, table)
  },
  describe(params) {
    const cells = editedCells(params)
    const [first] = cells
    if (!first) return "Edit cells"
    if (cells.length === 1) {
      return `Change "${first.column}" from ${shownValue(first.was)} to ${shownValue(first.value)}`
    }
    const to = cells.every((cell) => cell.value === first.value)
      ? ` to ${shownValue(first.value)}`
      : ""
    return `Change ${cells.length} cells in ${quoted([...editsByColumn(params).keys()])}${to}`
  },
  toPandas(params, table) {
    return [...editsByColumn(params)].map(([name, edits]) => {
      const column = getColumn(table, name)
      const old = new Map(
        table.rowIds.map((id, index) => [id, column.values[index]])
      )
      const values = [...edits].map(
        ([row, value]) =>
          `${row}: ${py(editedValue(column, old.get(row), value))}`
      )
      return `set_cells(df, ${py(name)}, {${values.join(", ")}})`
    })
  },
}

const dropColumns: WranglerOperation = {
  id: "dropColumns",
  label: "Drop columns",
  category: "Schema",
  description: "Remove columns.",
  params: [{ kind: "columns", name: "columns", label: "Columns" }],
  apply(table, params) {
    const names = list(params, "columns")
    names.forEach((name) => getColumn(table, name))
    return {
      ...table,
      columns: table.columns.filter((column) => !names.includes(column.name)),
    }
  },
  describe: (params) => `Drop ${quoted(list(params, "columns"))}`,
  toPandas: (params) => [
    `df = df.drop(columns=${py(list(params, "columns"))})`,
  ],
}

const keepColumns: WranglerOperation = {
  id: "keepColumns",
  label: "Keep columns",
  category: "Schema",
  description: "Keep only the chosen columns and remove the rest.",
  params: [{ kind: "columns", name: "columns", label: "Columns" }],
  apply(table, params) {
    const names = list(params, "columns")
    names.forEach((name) => getColumn(table, name))
    return {
      ...table,
      columns: table.columns.filter((column) => names.includes(column.name)),
    }
  },
  describe: (params) => `Keep only ${quoted(list(params, "columns"))}`,
  toPandas(params, table) {
    const names = list(params, "columns")
    const kept = table.columns.filter((column) => names.includes(column.name))
    return [`df = df[${py(kept.map((column) => column.name))}].copy()`]
  },
}

const renameColumn: WranglerOperation = {
  id: "renameColumn",
  label: "Rename column",
  category: "Schema",
  description: "Give a column another name.",
  params: [{ kind: "column", name: "column", label: "Column" }, newName],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    const name = text(params, "newName")
    if (!name) throw new WranglerError("Enter a column name.")
    if (table.columns.some((item) => item !== column && item.name === name)) {
      throw new WranglerError(`There is already a column "${name}".`)
    }
    return replaceColumn(table, column.name, { name })
  },
  describe: (params) =>
    `Rename "${text(params, "column")}" to "${text(params, "newName")}"`,
  toPandas: (params) => [
    `df = df.rename(columns={${py(params.column)}: ${py(params.newName)}})`,
  ],
}

/** The names a header row gives: blank cells keep the column's old name, the rest step around those. */
function headerNames(columns: readonly WranglerColumn[], index: number) {
  const cells = columns.map(({ values }) => asText(values[index]))
  const blank = cells.map((cell) => !cell.trim())
  const order = columns
    .map((_, at) => at)
    .sort((a, b) => Number(blank[b]) - Number(blank[a]))
  const names = columnNames(
    order.map((at) => (blank[at] ? columns[at]!.name : cells[at]!))
  )
  return columns.map((_, at) => names[order.indexOf(at)]!)
}

const useRowAsHeaders: WranglerOperation = {
  id: "useRowAsHeaders",
  label: "Use a row as headers",
  category: "Schema",
  description:
    "Name the columns after a row, and remove it and the rows above it.",
  params: [{ kind: "number", name: "row", label: "Row", default: 1, min: 1 }],
  apply(table, params) {
    const row = headerRow(params)
    const count = table.rowIds.length
    if (row > count) {
      throw new WranglerError(
        count ? `Choose a row from 1 to ${count}.` : "There are no rows."
      )
    }
    const names = headerNames(table.columns, row - 1)
    const rest = takeRows(
      table,
      rowIndexes(table, (index) => index >= row)
    )
    return {
      ...rest,
      columns: rest.columns.map((column, at) => ({
        ...column,
        name: names[at]!,
      })),
    }
  },
  describe: (params) => `Use row ${text(params, "row") || 1} as headers`,
  toPandas(params) {
    const row = headerRow(params)
    return [
      `header = df.iloc[${row - 1}].astype(object).map(as_text, na_action="ignore").fillna("").tolist()`,
      "kept = {old for old, name in zip(df.columns, header) if not name.strip()}",
      "names = []",
      "for old, name in zip(df.columns, header):",
      "    new = name if name.strip() else old",
      "    copy = 0",
      "    while name.strip() and (new in kept or new in names):",
      "        copy += 1",
      '        new = f"{name}.{copy}"',
      "    names.append(new)",
      `df = df.iloc[${row}:].copy()`,
      "df.columns = names",
    ]
  },
}

const headerRow = (params: WranglerParams) => {
  const row = params.row === undefined ? 1 : number(params, "row")
  if (!Number.isInteger(row) || row < 1) {
    throw new WranglerError("Enter a row number, from 1.")
  }
  return row
}

const cloneColumn: WranglerOperation = {
  id: "cloneColumn",
  label: "Clone column",
  category: "Schema",
  description: "Copy a column to the end of the table.",
  params: [{ kind: "column", name: "column", label: "Column" }, newName],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    return addColumns(table, [{ ...column, name: text(params, "newName") }])
  },
  describe: (params) =>
    `Clone "${text(params, "column")}" as "${text(params, "newName")}"`,
  toPandas: (params) => [
    `${pyColumn(text(params, "newName"))} = ${pyColumn(text(params, "column"))}`,
  ],
}

const typeLabels: Record<WranglerColumnType, string> = {
  text: "Text",
  number: "Number",
  boolean: "True or false",
  date: "Date",
}

// dates only turn into text, and only text turns into dates
function typesFrom(column: WranglerColumn | undefined): WranglerColumnType[] {
  switch (column?.type) {
    case "date":
      return ["text"]
    case "number":
      return ["text", "boolean"]
    case "text":
      return isMixed(column)
        ? ["text", "number", "boolean", "date"]
        : ["number", "boolean", "date"]
    default:
      return ["text", "number"]
  }
}

const pyWords = () =>
  `{${[
    ...trueWords.map((word) => `${py(word)}: True`),
    ...falseWords.map((word) => `${py(word)}: False`),
  ].join(", ")}}`

function convertMixed(name: string, type: WranglerColumnType): string[] {
  const target = pyColumn(name)
  const map = (body: string) =>
    `${target}.map(lambda value: ${body}, na_action="ignore")`
  const code: Record<WranglerColumnType, string> = {
    text: pyAsText(name),
    number: `pd.to_numeric(${map('None if isinstance(value, (dict, list)) or hasattr(value, "isoformat") else value')}, errors="coerce")`,
    boolean: map(
      `value != 0 if isinstance(value, (int, float)) else ${pyWords()}.get(str(value).strip().lower())`
    ),
    date: `pd.to_datetime(${map('value if isinstance(value, str) or hasattr(value, "isoformat") else None')}, format="mixed", errors="coerce")`,
  }
  return [`${target} = ${code[type]}`]
}

const changeType: WranglerOperation = {
  id: "changeType",
  label: "Change column type",
  category: "Schema",
  description:
    "Read the values as another type. Values that don't fit become missing.",
  params: [
    { kind: "column", name: "column", label: "Column" },
    {
      kind: "select",
      name: "type",
      label: "New type",
      options: (params, table) =>
        typesFrom(
          table.columns.find((column) => column.name === params.column)
        ).map((value) => ({ value, label: typeLabels[value] })),
    },
  ],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    const type = params.type as WranglerColumnType
    if (column.type === type && !isMixed(column)) return table
    if (!typesFrom(column).includes(type)) {
      throw new WranglerError(
        `A ${column.type} column can't become a ${type} column.`
      )
    }
    return replaceColumn(table, column.name, {
      type,
      values: column.values.map((value) => convertValue(value, type)),
    })
  },
  describe: (params) =>
    `Change "${text(params, "column")}" to ${(typeLabels[params.type as WranglerColumnType] ?? "").toLowerCase()}`,
  toPandas(params, table) {
    const column = getColumn(table, text(params, "column"))
    const target = pyColumn(column.name)
    const from = column.type
    const map = (body: string) => [
      `${target} = ${target}.map(${body}, na_action="ignore")`,
    ]
    const type = params.type as WranglerColumnType
    if (isMixed(column)) return convertMixed(column.name, type)
    switch (type) {
      case from:
        return []
      case "text":
        if (from === "boolean") {
          return [`${target} = ${target}.map({True: "true", False: "false"})`]
        }
        return from === "date"
          ? map(
              `lambda value: value.strftime("%Y-%m-%d" if value == value.normalize() else "%Y-%m-%dT%H:%M:%S")`
            )
          : map(
              `lambda value: str(int(value)) if float(value).is_integer() else str(value)`
            )
      case "number":
        return from === "boolean"
          ? [`${target} = ${target}.map({True: 1, False: 0})`]
          : [`${target} = pd.to_numeric(${target}, errors="coerce")`]
      case "boolean": {
        if (from === "number") return map("lambda value: value != 0")
        return [
          `${target} = ${target}.str.strip().str.lower().map(${pyWords()})`,
        ]
      }
      case "date":
        return [
          `${target} = pd.to_datetime(${target}, format="mixed", errors="coerce")`,
        ]
      default:
        return []
    }
  },
}

// Find and replace

const chosenColumns = (table: WranglerTable, names: readonly string[]) =>
  names.length ? names.map((name) => getColumn(table, name)) : table.columns

const optionalColumns: WranglerParam = {
  kind: "columns",
  name: "columns",
  label: "Columns to check (all when empty)",
  optional: true,
}

const inColumns = (params: WranglerParams) => {
  const names = list(params, "columns")
  return names.length ? ` in ${quoted(names)}` : ""
}

const dropDuplicates: WranglerOperation = {
  id: "dropDuplicates",
  label: "Drop duplicate rows",
  category: "Find and replace",
  description: "Keep one of each set of rows with the same values.",
  params: [
    optionalColumns,
    {
      kind: "select",
      name: "keep",
      label: "Keep",
      options: [
        { value: "first", label: "First" },
        { value: "last", label: "Last" },
      ],
    },
  ],
  apply(table, params) {
    const keys = rowKeys(
      chosenColumns(table, list(params, "columns")),
      table.rowIds.length
    )
    const kept = new Map<unknown, number>()
    keys.forEach((key, index) => {
      if (params.keep === "last" || !kept.has(key)) kept.set(key, index)
    })
    return takeRows(
      table,
      rowIndexes(table, (index) => kept.get(keys[index]) === index)
    )
  },
  describe: (params) => `Drop duplicate rows${inColumns(params)}`,
  toPandas(params, table) {
    const names = list(params, "columns")
    const nested = nestedColumns(chosenColumns(table, names))
    if (nested.length) {
      return [
        `keys = df${names.length ? `[${py(names)}]` : ""}.copy()`,
        ...nested.map(({ name }) => pyMap(`keys[${py(name)}]`, "nested_key")),
        `df = df[~keys.duplicated(keep=${py(params.keep)})]`,
      ]
    }
    return [
      `df = df.drop_duplicates(${names.length ? `subset=${py(names)}, ` : ""}keep=${py(params.keep)})`,
    ]
  },
}

const dropMissing: WranglerOperation = {
  id: "dropMissing",
  label: "Drop rows with missing values",
  category: "Find and replace",
  description: "Remove rows that have missing values.",
  params: [
    optionalColumns,
    {
      kind: "select",
      name: "how",
      label: "Drop a row when",
      options: [
        { value: "any", label: "Any value is missing" },
        { value: "all", label: "All values are missing" },
      ],
    },
  ],
  apply(table, params) {
    const columns = chosenColumns(table, list(params, "columns"))
    const missing = (index: number) => (column: WranglerColumn) =>
      column.values[index] === null
    return takeRows(
      table,
      rowIndexes(table, (index) =>
        params.how === "all"
          ? !columns.every(missing(index))
          : !columns.some(missing(index))
      )
    )
  },
  describe: (params) =>
    `Drop rows with ${params.how === "all" ? "only " : ""}missing values${inColumns(params)}`,
  toPandas(params) {
    const names = list(params, "columns")
    return [
      `df = df.dropna(${names.length ? `subset=${py(names)}, ` : ""}how=${py(params.how)})`,
    ]
  },
}

const fillLabels = {
  value: "A value",
  mode: "The most common value",
  previous: "The value above",
  next: "The value below",
  mean: "The mean",
  median: "The median",
}
type Fill = keyof typeof fillLabels

function fillValue(column: WranglerColumn, params: WranglerParams): unknown {
  if (params.method === "value") return parseOperand(params.value, column.type)
  const profile = profileWranglerColumn(column)
  if (!profile.top.length) {
    throw new WranglerError(`"${column.name}" has no values to fill from.`)
  }
  if (params.method === "mode") return profile.top[0]!.value
  requireType(column, "number")
  return params.method === "mean"
    ? profile.numbers?.mean
    : profile.numbers?.median
}

const fillMissing: WranglerOperation = {
  id: "fillMissing",
  label: "Fill missing values",
  category: "Find and replace",
  description: "Replace missing values in a column.",
  params: [
    { kind: "column", name: "column", label: "Column" },
    {
      kind: "select",
      name: "method",
      label: "Fill with",
      options: (params, table) => {
        const type = table.columns.find(
          (column) => column.name === params.column
        )?.type
        return (Object.keys(fillLabels) as Fill[])
          .filter(
            (value) =>
              type === "number" || (value !== "mean" && value !== "median")
          )
          .map((value) => ({ value, label: fillLabels[value] }))
      },
    },
    {
      kind: "value",
      name: "value",
      label: "Value",
      column: "column",
      visible: (params) => params.method === "value",
    },
  ],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    if (params.method === "previous" || params.method === "next") {
      const values = [...column.values]
      const step = params.method === "previous" ? 1 : -1
      for (
        let index = step === 1 ? 1 : values.length - 2;
        index >= 0 && index < values.length;
        index += step
      ) {
        if (values[index] === null) values[index] = values[index - step]
      }
      return replaceColumn(table, column.name, { values })
    }
    const value = fillValue(column, params)
    return replaceColumn(table, column.name, {
      values: column.values.map((old) => (old === null ? value : old)),
    })
  },
  describe: (params) =>
    `Fill missing "${text(params, "column")}" with ${
      params.method === "value"
        ? `"${text(params, "value")}"`
        : (fillLabels[params.method as Fill] ?? "").toLowerCase()
    }`,
  toPandas(params, table) {
    const column = getColumn(table, text(params, "column"))
    const target = pyColumn(column.name)
    const fills: Record<Fill, () => string> = {
      previous: () => "ffill()",
      next: () => "bfill()",
      mean: () => `fillna(${target}.mean())`,
      median: () => `fillna(${target}.median())`,
      mode: () => `fillna(${target}.mode().iloc[0])`,
      value: () => `fillna(${py(parseOperand(params.value, column.type))})`,
    }
    // pandas can't order every mix of types, so equally common values need a key
    if (params.method === "mode" && nestedColumns([column]).length) {
      return [
        `keys = ${target}.map(nested_key, na_action="ignore")`,
        "common = min(keys.mode(), key=lambda key: sort_key(nested_value(key)))",
        `${target} = keys.fillna(common).map(nested_value)`,
      ]
    }
    if (params.method === "mode" && isMixed(column)) {
      return [
        `${target} = ${target}.fillna(min(${target}.mode(), key=sort_key))`,
      ]
    }
    return [`${target} = ${target}.${fills[params.method as Fill]()}`]
  },
}

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const wholeCell = (params: WranglerParams, column: WranglerColumn) =>
  column.type !== "text" || params.wholeCell === true

const isTextColumn = (params: WranglerParams, table: WranglerTable) =>
  table.columns.find((column) => column.name === params.column)?.type === "text"

const findReplace: WranglerOperation = {
  id: "findReplace",
  label: "Find and replace",
  category: "Find and replace",
  description: "Replace text or values in a column.",
  params: [
    { kind: "column", name: "column", label: "Column" },
    { kind: "value", name: "find", label: "Find", column: "column" },
    {
      kind: "value",
      name: "replacement",
      label: "Replace with",
      column: "column",
      optional: true,
    },
    {
      kind: "boolean",
      name: "matchCase",
      label: "Match case",
      visible: isTextColumn,
    },
    {
      kind: "boolean",
      name: "wholeCell",
      label: "Match the whole cell",
      visible: isTextColumn,
    },
  ],
  apply(table, params) {
    const column = getColumn(table, text(params, "column"))
    const find = parseOperand(params.find, column.type)
    const replacement = parseOperand(params.replacement, column.type)
    if (find === "") throw new WranglerError("Enter the text to find.")
    if (wholeCell(params, column)) {
      const fold = (value: unknown) => {
        if (column.type !== "text") return valueKey(value)
        return params.matchCase ? asText(value) : asText(value).toLowerCase()
      }
      const key = fold(find)
      return mapColumns(table, [column.name], (value: unknown) =>
        fold(value) === key ? replacement : value
      )
    }
    const pattern = new RegExp(
      escapeRegExp(String(find)),
      params.matchCase ? "gu" : "giu"
    )
    return mapColumns(table, [column.name], (value: unknown) => {
      const old = asText(value)
      const next = old.replace(pattern, () => String(replacement))
      return next === old ? value : next
    })
  },
  describe: (params) =>
    `Replace "${text(params, "find")}" with "${text(params, "replacement")}" in "${text(params, "column")}"`,
  toPandas(params, table) {
    const column = getColumn(table, text(params, "column"))
    const target = pyColumn(column.name)
    const find = parseOperand(params.find, column.type)
    const replacement = py(parseOperand(params.replacement, column.type))
    const mixed = isMixed(column)
    if (wholeCell(params, column)) {
      const read = mixed ? pyAsText(column.name) : target
      const folds = column.type === "text" && !params.matchCase
      const mask = folds
        ? `${read}.str.lower() == ${py(String(find).toLowerCase())}`
        : `${read} == ${py(find)}`
      return [`df.loc[${mask}, ${py(column.name)}] = ${replacement}`]
    }
    const replace = params.matchCase
      ? `str.replace(${py(find)}, ${replacement}, regex=False)`
      : `str.replace(re.escape(${py(find)}), lambda match: ${replacement}, case=False, regex=True)`
    return mixed
      ? [
          `text = ${pyAsText(column.name)}`,
          `replaced = text.${replace}`,
          `${target} = ${target}.mask(text.notna() & (replaced != text), replaced)`,
        ]
      : [`${target} = ${target}.${replace}`]
  },
}

// Format

function formatText(
  id: string,
  label: string,
  description: string,
  method: string,
  change: (value: string) => string
): WranglerOperation {
  return {
    id,
    label,
    category: "Format",
    description,
    params: [
      { kind: "columns", name: "columns", label: "Columns", types: ["text"] },
    ],
    apply(table, params) {
      const names = list(params, "columns")
      names.forEach((name) => requireType(getColumn(table, name), "text"))
      return mapColumns(table, names, (value: unknown) =>
        typeof value === "string" ? change(value) : value
      )
    },
    describe: (params) => `${label}: ${quoted(list(params, "columns"))}`,
    toPandas: (params, table) =>
      list(params, "columns").map((name) => {
        const target = pyColumn(name)
        return isMixed(getColumn(table, name))
          ? `${target} = ${target}.map(lambda value: value.${method}() if isinstance(value, str) else value, na_action="ignore")`
          : `${target} = ${target}.str.${method}()`
      }),
  }
}

const trimText = formatText(
  "trimText",
  "Trim spaces",
  "Remove spaces from the start and end of text.",
  "strip",
  (value) => value.trim()
)
const lowercase = formatText(
  "lowercase",
  "Convert to lowercase",
  "Change text to lowercase.",
  "lower",
  (value) => value.toLowerCase()
)
const uppercase = formatText(
  "uppercase",
  "Convert to uppercase",
  "Change text to uppercase.",
  "upper",
  (value) => value.toUpperCase()
)
const capitalize = formatText(
  "capitalize",
  "Capitalize first letter",
  "Make the first letter uppercase and the rest lowercase.",
  "capitalize",
  (value) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()
)

const splitCount = (params: WranglerParams) => {
  const parts = number(params, "parts")
  if (!Number.isInteger(parts) || parts < 2 || parts > 20) {
    throw new WranglerError("Split into 2 to 20 columns.")
  }
  return parts
}

const splitText: WranglerOperation = {
  id: "splitText",
  label: "Split text",
  category: "Format",
  description:
    "Split text into new columns. The last one holds whatever is left.",
  params: [
    { kind: "column", name: "column", label: "Column", types: ["text"] },
    { kind: "text", name: "delimiter", label: "Split at", default: "," },
    {
      kind: "number",
      name: "parts",
      label: "Number of columns",
      default: 2,
      min: 2,
      max: 20,
    },
  ],
  apply(table, params) {
    const column = requireType(getColumn(table, text(params, "column")), "text")
    const delimiter = text(params, "delimiter")
    if (!delimiter) throw new WranglerError("Enter the text to split at.")
    const parts = splitCount(params)
    const split = column.values.map((value) => {
      if (value === null) return []
      const pieces = asText(value).split(delimiter)
      return pieces.length <= parts
        ? pieces
        : [
            ...pieces.slice(0, parts - 1),
            pieces.slice(parts - 1).join(delimiter),
          ]
    })
    return addColumns(
      table,
      Array.from({ length: parts }, (_, part) => ({
        name: `${column.name}_${part + 1}`,
        type: "text" as const,
        values: split.map((pieces) => pieces[part] ?? null),
      }))
    )
  },
  describe: (params) =>
    `Split "${text(params, "column")}" at "${text(params, "delimiter")}"`,
  toPandas(params, table) {
    const name = text(params, "column")
    const source = isMixed(getColumn(table, name))
      ? pyAsText(name)
      : pyColumn(name)
    const parts = splitCount(params)
    const names = Array.from({ length: parts }, (_, i) => `${name}_${i + 1}`)
    return [
      `df[${py(names)}] = ${source}.str.split(${py(params.delimiter)}, n=${parts - 1}, expand=True, regex=False).reindex(columns=range(${parts}))`,
    ]
  },
}

const dateParts = {
  year: { label: "Year", read: (date: Date) => date.getFullYear() },
  month: { label: "Month", read: (date: Date) => date.getMonth() + 1 },
  day: { label: "Day", read: (date: Date) => date.getDate() },
  hour: { label: "Hour", read: (date: Date) => date.getHours() },
  weekday: {
    label: "Weekday",
    read: (date: Date) => date.toLocaleDateString("en-US", { weekday: "long" }),
  },
}
type DatePart = keyof typeof dateParts

const datePart: WranglerOperation = {
  id: "datePart",
  label: "Extract part of a date",
  category: "Format",
  description: "Put the year, month, day, hour or weekday in a new column.",
  params: [
    { kind: "column", name: "column", label: "Column", types: ["date"] },
    {
      kind: "select",
      name: "part",
      label: "Part",
      options: Object.entries(dateParts).map(([value, { label }]) => ({
        value,
        label,
      })),
    },
    newName,
  ],
  apply(table, params) {
    const column = requireType(getColumn(table, text(params, "column")), "date")
    const part = params.part as DatePart
    return addColumns(table, [
      {
        name: text(params, "newName"),
        type: part === "weekday" ? "text" : "number",
        values: (column.values as (Date | null)[]).map(
          (value) => value && dateParts[part].read(value)
        ),
      },
    ])
  },
  describe: (params) =>
    `Extract the ${text(params, "part")} of "${text(params, "column")}" as "${text(params, "newName")}"`,
  toPandas: (params) => [
    `${pyColumn(text(params, "newName"))} = ${pyColumn(text(params, "column"))}.dt.${params.part === "weekday" ? "day_name()" : text(params, "part")}`,
  ],
}

// Numeric

const numberColumns: WranglerParam = {
  kind: "columns",
  name: "columns",
  label: "Columns",
  types: ["number"],
}

/** Rounds halves to the even digit, like NumPy. */
function roundEven(value: number, decimals: number): number {
  const factor = 10 ** decimals
  const scaled = value * factor
  if (!Number.isFinite(scaled)) return value
  const floor = Math.floor(scaled)
  const rest = scaled - floor
  const whole = rest === 0.5 ? floor + Math.abs(floor % 2) : Math.round(scaled)
  return whole / factor || 0
}

const decimalsOf = (params: WranglerParams) => {
  const decimals = number(params, "decimals")
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 10) {
    throw new WranglerError("Use 0 to 10 decimals.")
  }
  return decimals
}

const round: WranglerOperation = {
  id: "round",
  label: "Round",
  category: "Numeric",
  description:
    "Round to a number of decimals. Halves go to the even digit, as in pandas.",
  params: [
    numberColumns,
    {
      kind: "number",
      name: "decimals",
      label: "Decimals",
      default: 0,
      min: 0,
      max: 10,
    },
  ],
  apply(table, params) {
    const names = list(params, "columns")
    const decimals = decimalsOf(params)
    names.forEach((name) => requireType(getColumn(table, name), "number"))
    return mapColumns(table, names, (value: number) =>
      roundEven(value, decimals)
    )
  },
  describe: (params) =>
    `Round ${quoted(list(params, "columns"))} to ${text(params, "decimals")} decimals`,
  toPandas: (params) =>
    list(params, "columns").map(
      (name) =>
        `${pyColumn(name)} = ${pyColumn(name)}.round(${decimalsOf(params)})`
    ),
}

function roundTo(
  id: string,
  label: string,
  description: string,
  method: "floor" | "ceil"
): WranglerOperation {
  return {
    id,
    label,
    category: "Numeric",
    description,
    params: [numberColumns],
    apply(table, params) {
      const names = list(params, "columns")
      names.forEach((name) => requireType(getColumn(table, name), "number"))
      return mapColumns(
        table,
        names,
        (value: number) => Math[method](value) || 0
      )
    },
    describe: (params) => `${label}: ${quoted(list(params, "columns"))}`,
    toPandas: (params) =>
      list(params, "columns").map(
        (name) => `${pyColumn(name)} = np.${method}(${pyColumn(name)})`
      ),
  }
}

const roundDown = roundTo(
  "roundDown",
  "Round down",
  "Round down to a whole number.",
  "floor"
)
const roundUp = roundTo(
  "roundUp",
  "Round up",
  "Round up to a whole number.",
  "ceil"
)

const scale: WranglerOperation = {
  id: "scale",
  label: "Scale to a range",
  category: "Numeric",
  description:
    "Stretch or shrink numbers to fit between a minimum and maximum.",
  params: [
    { kind: "column", name: "column", label: "Column", types: ["number"] },
    { kind: "number", name: "minimum", label: "New minimum", default: 0 },
    { kind: "number", name: "maximum", label: "New maximum", default: 1 },
  ],
  apply(table, params) {
    const column = requireType(
      getColumn(table, text(params, "column")),
      "number"
    )
    const minimum = number(params, "minimum")
    const maximum = number(params, "maximum")
    if (minimum >= maximum) {
      throw new WranglerError("The new maximum must be above the new minimum.")
    }
    const { min, max } = profileWranglerColumn(column)
    if (min === max) {
      throw new WranglerError(
        `"${column.name}" needs at least two different values.`
      )
    }
    const low = min as number
    const span = (max as number) - low
    return mapColumns(
      table,
      [column.name],
      (value: number) => ((value - low) / span) * (maximum - minimum) + minimum
    )
  },
  describe: (params) =>
    `Scale "${text(params, "column")}" to ${text(params, "minimum")}–${text(params, "maximum")}`,
  toPandas(params) {
    const target = pyColumn(text(params, "column"))
    const minimum = number(params, "minimum")
    return [
      `low, high = ${target}.min(), ${target}.max()`,
      `${target} = (${target} - low) / (high - low) * ${py(number(params, "maximum") - minimum)} + ${py(minimum)}`,
    ]
  },
}

// Formulas

const operators: WranglerOption[] = [
  { value: "+", label: "+ plus" },
  { value: "-", label: "− minus" },
  { value: "*", label: "× times" },
  { value: "/", label: "÷ divided by" },
]

const calculate: WranglerOperation = {
  id: "calculate",
  label: "Calculate a column",
  category: "Formulas",
  description:
    "Add, subtract, multiply or divide a column by another column or a number.",
  params: [
    { kind: "column", name: "column", label: "Column", types: ["number"] },
    { kind: "select", name: "operator", label: "Operator", options: operators },
    {
      kind: "select",
      name: "with",
      label: "With",
      options: [
        { value: "column", label: "Another column" },
        { value: "number", label: "A number" },
      ],
    },
    {
      kind: "column",
      name: "other",
      label: "Other column",
      types: ["number"],
      visible: (params) => params.with !== "number",
    },
    {
      kind: "number",
      name: "amount",
      label: "Number",
      default: 1,
      visible: (params) => params.with === "number",
    },
    newName,
  ],
  apply(table, params) {
    const left = requireType(getColumn(table, text(params, "column")), "number")
    const amount = params.with === "number" ? number(params, "amount") : 0
    const right =
      params.with === "number"
        ? undefined
        : requireType(getColumn(table, text(params, "other")), "number")
    const values = (left.values as (number | null)[]).map((a, index) => {
      const b = right ? (right.values[index] as number | null) : amount
      if (a === null || b === null) return null
      const result =
        params.operator === "+"
          ? a + b
          : params.operator === "-"
            ? a - b
            : params.operator === "*"
              ? a * b
              : a / b
      return Number.isNaN(result) ? null : result
    })
    return addColumns(table, [
      { name: text(params, "newName"), type: "number", values },
    ])
  },
  describe: (params) =>
    `Calculate "${text(params, "newName")}" = "${text(params, "column")}" ${text(params, "operator")} ${
      params.with === "number"
        ? text(params, "amount")
        : `"${text(params, "other")}"`
    }`,
  toPandas: (params) => [
    `${pyColumn(text(params, "newName"))} = ${pyColumn(text(params, "column"))} ${text(params, "operator")} ${
      params.with === "number"
        ? py(number(params, "amount"))
        : pyColumn(text(params, "other"))
    }`,
  ],
}

const combineColumns: WranglerOperation = {
  id: "combineColumns",
  label: "Combine columns",
  category: "Formulas",
  description:
    "Join the values of several columns as text, in the order you choose them. Missing values are left out.",
  params: [
    { kind: "columns", name: "columns", label: "Columns" },
    {
      kind: "text",
      name: "separator",
      label: "Text between values",
      default: " ",
      optional: true,
    },
    newName,
  ],
  apply(table, params) {
    const columns = list(params, "columns").map((name) =>
      getColumn(table, name)
    )
    const separator = text(params, "separator")
    return addColumns(table, [
      {
        name: text(params, "newName"),
        type: "text",
        values: table.rowIds.map((_, index) => {
          const parts = columns
            .map(({ values }) => values[index])
            .filter((value) => value !== null)
          return parts.length ? parts.map(asText).join(separator) : null
        }),
      },
    ])
  },
  describe: (params) =>
    `Combine ${quoted(list(params, "columns"))} as "${text(params, "newName")}"`,
  toPandas: (params) => [
    `${pyColumn(text(params, "newName"))} = [join_text(values, ${py(text(params, "separator"))}) for values in zip(${list(
      params,
      "columns"
    )
      .map((name) => `${pyColumn(name)}.astype(object)`)
      .join(", ")})]`,
  ],
}

const textLength: WranglerOperation = {
  id: "textLength",
  label: "Calculate text length",
  category: "Formulas",
  description: "Put the number of characters in a new column.",
  params: [
    { kind: "column", name: "column", label: "Column", types: ["text"] },
    newName,
  ],
  apply(table, params) {
    const column = requireType(getColumn(table, text(params, "column")), "text")
    return addColumns(table, [
      {
        name: text(params, "newName"),
        type: "number",
        values: column.values.map((value) =>
          value === null ? null : [...asText(value)].length
        ),
      },
    ])
  },
  describe: (params) =>
    `Text length of "${text(params, "column")}" as "${text(params, "newName")}"`,
  toPandas(params, table) {
    const name = text(params, "column")
    const source = isMixed(getColumn(table, name))
      ? pyAsText(name)
      : pyColumn(name)
    return [`${pyColumn(text(params, "newName"))} = ${source}.str.len()`]
  },
}

const oneHotLimit = 100

const oneHotEncode: WranglerOperation = {
  id: "oneHotEncode",
  label: "One-hot encode",
  category: "Formulas",
  description: "Replace a column with one true-or-false column per value.",
  params: [
    {
      kind: "column",
      name: "column",
      label: "Column",
      types: ["text", "boolean"],
    },
  ],
  apply(table, params) {
    const column = requireType(
      getColumn(table, text(params, "column")),
      "text",
      "boolean"
    )
    // values that read the same share a column
    const values =
      column.type === "text"
        ? column.values.map((value) => (value === null ? null : asText(value)))
        : column.values
    const distinct = [...new Set(values)]
      .filter((value) => value !== null)
      .sort((a, b) => compareValues(a, b))
    if (distinct.length > oneHotLimit) {
      throw new WranglerError(
        `"${column.name}" has ${distinct.length} different values; one-hot encoding allows ${oneHotLimit}.`
      )
    }
    return addColumns(
      {
        ...table,
        columns: table.columns.filter((item) => item !== column),
      },
      distinct.map((value) => ({
        // Python's spelling of booleans, as pandas names them
        name: `${column.name}_${typeof value === "boolean" ? py(value) : String(value)}`,
        type: "boolean",
        values: values.map((item) => item === value),
      }))
    )
  },
  describe: (params) => `One-hot encode "${text(params, "column")}"`,
  toPandas(params, table) {
    const name = text(params, "column")
    return [
      ...(isMixed(getColumn(table, name))
        ? [`${pyColumn(name)} = ${pyAsText(name)}`]
        : []),
      `df = pd.get_dummies(df, columns=[${py(name)}], dtype=bool)`,
    ]
  },
}

// Group by and aggregate

export const wranglerAggregations: readonly (WranglerOption & {
  pandas: string
  numbersOnly?: boolean
})[] = [
  { value: "count", label: "Count", pandas: "count" },
  { value: "distinct", label: "Distinct values", pandas: "nunique" },
  { value: "sum", label: "Sum", pandas: "sum", numbersOnly: true },
  { value: "mean", label: "Mean", pandas: "mean", numbersOnly: true },
  { value: "median", label: "Median", pandas: "median", numbersOnly: true },
  { value: "min", label: "Minimum", pandas: "min", numbersOnly: true },
  { value: "max", label: "Maximum", pandas: "max", numbersOnly: true },
  { value: "first", label: "First", pandas: "first" },
  { value: "last", label: "Last", pandas: "last" },
]

function aggregate(values: unknown[], name: string): unknown {
  switch (name) {
    case "count":
      return values.length
    case "distinct":
      return new Set(values.map(valueKey)).size
    case "first":
      return values[0] ?? null
    case "last":
      return values.at(-1) ?? null
  }
  const numbers = [...(values as number[])].sort((a, b) => a - b)
  if (name === "sum") return numbers.reduce((sum, value) => sum + value, 0)
  if (!numbers.length) return null
  const middle = (numbers.length - 1) / 2
  switch (name) {
    case "mean":
      return numbers.reduce((sum, value) => sum + value, 0) / numbers.length
    case "median":
      return (numbers[Math.floor(middle)]! + numbers[Math.ceil(middle)]!) / 2
    case "min":
      return numbers[0]
    case "max":
      return numbers.at(-1)
  }
  throw new WranglerError(`There is no aggregation "${name}".`)
}

const aggregationsOf = (params: WranglerParams) =>
  ((params.aggregations as WranglerAggregation[] | undefined) ?? []).filter(
    (item) => item.column
  )

const aggregationName = (item: WranglerAggregation) =>
  `${item.column}_${item.function}`

const groupBy: WranglerOperation = {
  id: "groupBy",
  label: "Group by and aggregate",
  category: "Group by and aggregate",
  description:
    "Turn each group of equal values into one row. Counts rows when you add no aggregation.",
  params: [
    { kind: "columns", name: "columns", label: "Group by" },
    {
      kind: "aggregations",
      name: "aggregations",
      label: "Aggregations",
      optional: true,
    },
  ],
  apply(table, params) {
    const keys = list(params, "columns").map((name) => getColumn(table, name))
    const groups = new Map<unknown, number[]>()
    rowKeys(keys, table.rowIds.length).forEach((key, index) => {
      const rows = groups.get(key)
      if (rows) rows.push(index)
      else groups.set(key, [index])
    })
    const sorted = [...groups.values()].sort((a, b) => {
      for (const { values } of keys) {
        const order = compareValues(values[a[0]!], values[b[0]!])
        if (order) return order
      }
      return 0
    })
    const aggregations = aggregationsOf(params)
    const results = aggregations.map((item): WranglerColumn => {
      const column = getColumn(table, item.column)
      const definition = wranglerAggregations.find(
        (option) => option.value === item.function
      )
      if (!definition) {
        throw new WranglerError(`There is no aggregation "${item.function}".`)
      }
      if (definition.numbersOnly) requireType(column, "number")
      const keepsType = item.function === "first" || item.function === "last"
      return {
        name: aggregationName(item),
        type: keepsType ? column.type : "number",
        values: sorted.map((rows) =>
          aggregate(
            rows
              .map((index) => column.values[index])
              .filter((value) => value !== null),
            item.function
          )
        ),
      }
    })
    return addColumns(
      {
        rowSet: {},
        rowIds: sorted.map((_, index) => index),
        columns: keys.map((column) => ({
          ...column,
          values: sorted.map((rows) => column.values[rows[0]!]),
        })),
      },
      results.length
        ? results
        : [
            {
              name: "count",
              type: "number",
              values: sorted.map((rows) => rows.length),
            },
          ]
    )
  },
  describe: (params) =>
    `Group by ${quoted(list(params, "columns"))}: ${
      aggregationsOf(params).map(aggregationName).join(", ") || "count"
    }`,
  toPandas(params, table) {
    const names = list(params, "columns")
    // pandas can't order every mix of types while grouping, so that waits
    const key = pySortKey(table, names)
    const grouped = `df = df.groupby(${py(names)}, dropna=False${key && ", sort=False"})`
    const sorted = key
      ? [
          `df = df.sort_values(by=${py(names)}, kind="stable", ignore_index=True${key})`,
        ]
      : []
    const aggregations = aggregationsOf(params)
    const isNestedColumn = (name: string) =>
      nestedColumns([getColumn(table, name)]).length > 0
    const keyed = new Set(
      [...names, ...aggregations.map((item) => item.column)].filter(
        isNestedColumn
      )
    )
    const toKeys = [...keyed].map((name) => pyMap(pyColumn(name), "nested_key"))
    const fromKeys = [
      ...names.filter(isNestedColumn),
      ...aggregations
        .filter(
          (item) =>
            (item.function === "first" || item.function === "last") &&
            isNestedColumn(item.column)
        )
        .map(aggregationName),
    ].map((name) => pyMap(pyColumn(name), "nested_value"))
    if (!aggregations.length) {
      return [
        ...toKeys,
        `${grouped}.size().reset_index(name="count")`,
        ...fromKeys,
        ...sorted,
      ]
    }
    const entries = aggregations.map((item) => {
      const { pandas } = wranglerAggregations.find(
        (option) => option.value === item.function
      )!
      return `    ${py(aggregationName(item))}: (${py(item.column)}, ${py(pandas)}),`
    })
    return [
      ...toKeys,
      `${grouped}.agg(**{`,
      ...entries,
      `}).reset_index()`,
      ...fromKeys,
      ...sorted,
    ]
  },
}

/** The operations `<DataWrangler>` offers when `operations` is omitted, in the order they are listed. */
export const builtInWranglerOperations: readonly WranglerOperation[] = [
  sort,
  filter,
  dropRows,
  editCells,
  dropColumns,
  keepColumns,
  renameColumn,
  useRowAsHeaders,
  cloneColumn,
  expandObject,
  listToRows,
  changeType,
  dropDuplicates,
  dropMissing,
  fillMissing,
  findReplace,
  trimText,
  lowercase,
  uppercase,
  capitalize,
  splitText,
  datePart,
  round,
  roundDown,
  roundUp,
  scale,
  calculate,
  combineColumns,
  textLength,
  oneHotEncode,
  groupBy,
]

export const optionsOf = (
  param: Extract<WranglerParam, { kind: "select" }>,
  params: WranglerParams,
  table: WranglerTable
) =>
  typeof param.options === "function"
    ? param.options(params, table)
    : param.options

export const isVisible = (
  param: WranglerParam,
  params: WranglerParams,
  table: WranglerTable
) => param.visible?.(params, table) ?? true

/** Fills in defaults and replaces choices that no longer apply. */
export function completeParams(
  operation: WranglerOperation,
  params: WranglerParams,
  table: WranglerTable
): WranglerParams {
  const next = { ...params }
  for (const param of operation.params) {
    if (param.kind === "select") {
      const options = optionsOf(param, next, table)
      if (!options.some((option) => option.value === next[param.name])) {
        next[param.name] = options[0]?.value
      }
    } else if (next[param.name] === undefined && "default" in param) {
      next[param.name] = param.default
    }
  }
  return next
}

/** True once every visible field that needs a value has one. */
export function areParamsComplete(
  operation: WranglerOperation,
  params: WranglerParams,
  table: WranglerTable
): boolean {
  return operation.params.every((param) => {
    if (param.optional || param.kind === "boolean") return true
    if (!isVisible(param, params, table)) return true
    const value = params[param.name]
    return Array.isArray(value)
      ? value.length > 0
      : value !== undefined && value !== null && value !== ""
  })
}

/** Whether a column field offers this column. */
export function takesColumn(
  {
    types,
    holds,
  }: { types?: readonly WranglerColumnType[]; holds?: "object" | "list" },
  { type, values }: WranglerColumn
) {
  if (types && !types.includes(type)) return false
  if (!holds) return true
  // only a text column can hold them
  return (
    type === "text" && values.some(holds === "list" ? Array.isArray : isRecord)
  )
}

/** Parameters with the operation's first column field set to this column; `undefined` when it doesn't take one. */
export function paramsForColumn(
  operation: WranglerOperation,
  column: WranglerColumn
): WranglerParams | undefined {
  const [first] = operation.params
  if (first?.kind !== "column" && first?.kind !== "columns") return undefined
  if (!takesColumn(first, column)) return undefined
  return {
    [first.name]: first.kind === "column" ? column.name : [column.name],
  }
}
