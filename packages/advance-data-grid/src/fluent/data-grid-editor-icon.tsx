"use client"

import { makeStyles, tokens } from "@fluentui/react-components"
import type { ReactNode } from "react"

const useStyles = makeStyles({
  icon: {
    display: "inline-flex",
    flexShrink: 0,
    alignItems: "center",
    marginInlineStart: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground3,
    cursor: "pointer",
  },
})

/** The icon of a popup editor, at the end of its cell. */
export function DataGridEditorIcon({
  icon,
  onClick,
}: {
  icon: ReactNode
  onClick?: () => void
}) {
  const styles = useStyles()
  if (icon === undefined || icon === null) return null
  return (
    <span
      aria-hidden
      data-slot="data-grid-editor-icon"
      className={styles.icon}
      onClick={onClick}
    >
      {icon}
    </span>
  )
}
