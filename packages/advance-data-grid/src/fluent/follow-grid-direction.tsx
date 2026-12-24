"use client"

import { FluentProvider, useFluent } from "@fluentui/react-components"
import type { ReactNode } from "react"

import type { DataGridDirection } from "@/headless/grid-direction-feature"

/** Lets Fluent's components and popups follow the Grid's direction when the app reads the other way. */
export function FollowGridDirection({
  direction,
  children,
}: {
  direction: DataGridDirection
  children: ReactNode
}) {
  const { dir } = useFluent()
  if (dir === direction) return <>{children}</>
  return (
    <FluentProvider dir={direction} style={{ display: "contents" }}>
      {children}
    </FluentProvider>
  )
}
