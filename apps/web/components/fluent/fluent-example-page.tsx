"use client"

import {
  makeStyles,
  mergeClasses,
  Spinner,
  Subtitle2,
  Text,
  tokens,
} from "@fluentui/react-components"
import dynamic from "next/dynamic"
import Link from "next/link"
import type { ComponentType } from "react"

import { examples, type FluentSlug } from "@/examples/registry"

const loading = () => <Spinner label="Loading example" />

const components: Record<FluentSlug, ComponentType> = {
  "basic-grid": dynamic(
    () => import("@/examples/fluent/basic-grid").then((m) => m.BasicGrid),
    { loading }
  ),
  "virtual-scrolling": dynamic(
    () =>
      import("@/examples/fluent/virtual-scrolling").then(
        (m) => m.VirtualScrolling
      ),
    { loading }
  ),
  sorting: dynamic(
    () => import("@/examples/fluent/sorting").then((m) => m.Sorting),
    { loading }
  ),
  "column-pinning": dynamic(
    () =>
      import("@/examples/fluent/column-pinning").then((m) => m.ColumnPinning),
    { loading }
  ),
  "column-groups": dynamic(
    () => import("@/examples/fluent/column-groups").then((m) => m.ColumnGroups),
    { loading }
  ),
}

const useStyles = makeStyles({
  header: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  heading: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: "300px",
    minWidth: 0,
  },
  switch: { display: "flex", flexShrink: 0, gap: tokens.spacingHorizontalXS },
  version: {
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    color: tokens.colorNeutralForeground1,
    textDecorationLine: "none",
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
    },
  },
  current: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
    color: tokens.colorNeutralForeground1Selected,
    fontWeight: tokens.fontWeightSemibold,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: tokens.spacingVerticalM,
    minHeight: 0,
    padding: tokens.spacingHorizontalL,
    overflow: "auto",
  },
})

export function FluentExamplePage({ slug }: { slug: FluentSlug }) {
  const styles = useStyles()
  const example = examples.find((entry) => entry.slug === slug)
  const Example = components[slug]
  return (
    <>
      <header className={styles.header}>
        <div className={styles.heading}>
          <Subtitle2 as="h1" style={{ margin: 0 }}>
            {example?.title}
          </Subtitle2>
          <Text>{example?.description}</Text>
        </div>
        <nav aria-label="Grid version" className={styles.switch}>
          <Link href={`/examples/${slug}`} className={styles.version}>
            shadcn
          </Link>
          <Link
            href={`/fluent/examples/${slug}`}
            aria-current="page"
            className={mergeClasses(styles.version, styles.current)}
          >
            Fluent (preview)
          </Link>
        </nav>
      </header>
      <div className={styles.content}>
        <Example />
      </div>
    </>
  )
}
