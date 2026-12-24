"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import { NavigationRegular } from "@fluentui/react-icons"
import Link from "next/link"
import type { ReactNode } from "react"

import { useFluentShell } from "@/components/fluent/fluent-shell"

const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "flex-start",
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  text: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    color: tokens.colorNeutralForeground2,
  },
  group: { margin: 0, fontSize: tokens.fontSizeBase200 },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase400,
    color: tokens.colorNeutralForeground1,
  },
  description: { margin: 0 },
  versions: {
    display: "flex",
    flexShrink: 0,
    gap: tokens.spacingHorizontalXS,
    padding: tokens.spacingHorizontalXS,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  version: {
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    borderRadius: tokens.borderRadiusMedium,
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
})

export function FluentHeader({
  group,
  title,
  slug,
  children,
}: {
  group?: string
  title: string
  /** The example, when the page has a shadcn version too. */
  slug?: string
  children: ReactNode
}) {
  const styles = useStyles()
  const { sidebarOpen, toggleSidebar } = useFluentShell()
  return (
    <header className={styles.header}>
      <Button
        appearance="subtle"
        icon={<NavigationRegular />}
        aria-label="Toggle Sidebar"
        aria-expanded={sidebarOpen}
        onClick={toggleSidebar}
      />
      <div className={styles.text}>
        {group && <p className={styles.group}>{group}</p>}
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{children}</p>
      </div>
      {slug && (
        <nav aria-label="Grid version" className={styles.versions}>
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
      )}
    </header>
  )
}
