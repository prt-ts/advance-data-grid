export interface ColumnDefLike {
  id?: string
  accessorKey?: unknown
  header?: unknown
  columns?: ColumnDefLike[]
}

/** Mirrors TanStack's column id rule, for definitions whose columns are not built yet. */
export function getColumnDefId(def: ColumnDefLike): string | undefined {
  return (
    def.id ??
    (def.accessorKey === undefined
      ? undefined
      : String(def.accessorKey).replaceAll(".", "_")) ??
    (typeof def.header === "string" ? def.header : undefined)
  )
}
