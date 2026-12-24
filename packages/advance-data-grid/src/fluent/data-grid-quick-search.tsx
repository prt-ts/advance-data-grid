"use client"

import {
  Input,
  makeStyles,
  mergeClasses,
  type InputProps,
} from "@fluentui/react-components"
import { Search16Regular } from "@fluentui/react-icons"
import type { RowData } from "@tanstack/react-table"
import type { ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { useQuickSearch } from "@/shared/use-quick-search"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  root: { width: "100%", maxWidth: "320px" },
  input: { width: "100%", minWidth: 0 },
})

export interface DataGridQuickSearchProps<
  TData extends RowData = RowData,
> extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "type"> {
  /** Needed outside `<DataGridRoot>`; inside it the root's grid is used. */
  grid?: DataGridInstance<TData, unknown>
  /** Milliseconds to wait after typing before the rows are filtered. */
  debounceMs?: number
}

/** A search box that filters rows across every searchable column. */
export const DataGridQuickSearch = forwardRef(function DataGridQuickSearch<
  TData extends RowData = RowData,
>({
  grid: gridProp,
  debounceMs = 150,
  className,
  onChange,
  ...props
}: DataGridQuickSearchProps<TData>) {
  const styles = useStyles()
  const { value, setText, label, placeholder } = useQuickSearch(
    gridProp,
    debounceMs
  )

  return (
    <div
      data-slot="data-grid-quick-search"
      className={mergeClasses(styles.root, className)}
    >
      <Input
        type="search"
        contentBefore={<Search16Regular />}
        aria-label={label}
        placeholder={placeholder}
        className={styles.input}
        value={value}
        onChange={(event) => {
          setText(event.target.value)
          onChange?.(event)
        }}
        {...(props as Omit<InputProps, "value" | "defaultValue" | "type">)}
      />
    </div>
  )
})
