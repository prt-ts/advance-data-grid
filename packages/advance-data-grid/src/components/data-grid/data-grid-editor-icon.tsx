"use client"

import type { ReactNode } from "react"

/** The icon of a popup editor, at the end of its cell. */
export function DataGridEditorIcon({
  icon,
  onClick,
}: {
  icon: ReactNode
  onClick?: () => void
}) {
  if (icon === undefined || icon === null) return null
  return (
    <span
      aria-hidden
      data-slot="data-grid-editor-icon"
      className="ms-1 inline-flex shrink-0 cursor-pointer items-center text-muted-foreground [&_svg]:size-4"
      onClick={onClick}
    >
      {icon}
    </span>
  )
}
