"use client"

import {
  Button,
  Input,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import {
  ChevronDown16Regular,
  ChevronUp16Regular,
  Dismiss16Regular,
  Search16Regular,
} from "@fluentui/react-icons"
import type { ComponentProps } from "react"

import { useFind } from "@/shared/use-find"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  bar: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  input: { width: "100%", minWidth: 0, maxWidth: "320px" },
  status: {
    minWidth: "80px",
    paddingInline: tokens.spacingHorizontalXS,
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    color: tokens.colorNeutralForeground3,
  },
})

export interface DataGridFindProps extends ComponentProps<"div"> {
  /** Milliseconds to wait after typing before matches update. */
  debounceMs?: number
}

/** The find bar that Ctrl/Cmd+F opens in the grid: highlights matches and steps through them. */
export const DataGridFind = forwardRef(function DataGridFind({
  debounceMs = 150,
  className,
  ...props
}: DataGridFindProps) {
  const styles = useStyles()
  const find = useFind(debounceMs)
  if (!find.open) return null

  return (
    <div
      role="search"
      aria-label={find.label}
      data-slot="data-grid-find"
      className={mergeClasses(styles.bar, className)}
      {...props}
    >
      <Input
        {...find.inputProps}
        type="search"
        contentBefore={<Search16Regular />}
        className={styles.input}
        onChange={(_, { value }) => find.setText(value)}
      />
      <span
        aria-live="polite"
        aria-atomic
        data-slot="data-grid-find-status"
        className={styles.status}
      >
        {find.status}
      </span>
      <Button
        appearance="subtle"
        size="small"
        icon={<ChevronUp16Regular />}
        {...find.previous}
      />
      <Button
        appearance="subtle"
        size="small"
        icon={<ChevronDown16Regular />}
        {...find.next}
      />
      <Button
        appearance="subtle"
        size="small"
        icon={<Dismiss16Regular />}
        {...find.close}
      />
    </div>
  )
})
