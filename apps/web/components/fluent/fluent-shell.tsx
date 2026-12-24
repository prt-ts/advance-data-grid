"use client"

import {
  createDOMRenderer,
  FluentProvider,
  Label,
  makeStyles,
  mergeClasses,
  RendererProvider,
  renderToStyleElements,
  Select,
  SSRProvider,
  tokens,
} from "@fluentui/react-components"
import Link from "next/link"
import { usePathname, useServerInsertedHTML } from "next/navigation"
import { useId, useRef, useState } from "react"

import {
  fluentThemes,
  useFluentTheme,
  type FluentThemeName,
} from "@/components/fluent/theme"
import { examples, isFluentSlug } from "@/examples/registry"

const useStyles = makeStyles({
  app: {
    display: "flex",
    height: "100dvh",
    "@media (max-width: 700px)": { flexDirection: "column" },
  },
  side: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: tokens.spacingVerticalM,
    boxSizing: "border-box",
    width: "240px",
    padding: tokens.spacingHorizontalM,
    overflowY: "auto",
    backgroundColor: tokens.colorNeutralBackground2,
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: tokens.colorNeutralStroke2,
    "@media (max-width: 700px)": { width: "100%", maxHeight: "40%" },
  },
  list: { listStyleType: "none", margin: 0, padding: 0 },
  link: {
    display: "block",
    padding: `${tokens.spacingVerticalSNudge} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground1,
    textDecorationLine: "none",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground1Hover,
    },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
    },
  },
  title: { fontWeight: tokens.fontWeightSemibold },
  current: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
    color: tokens.colorNeutralForeground1Selected,
    fontWeight: tokens.fontWeightSemibold,
  },
  theme: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    marginTop: "auto",
  },
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    minHeight: 0,
  },
})

export function FluentShell({ children }: { children: React.ReactNode }) {
  const [renderer] = useState(() => createDOMRenderer())
  const flushed = useRef(false)
  // Next calls this on every streamed flush, but Griffel returns all styles each time.
  useServerInsertedHTML(() => {
    if (flushed.current) return
    flushed.current = true
    return <>{renderToStyleElements(renderer)}</>
  })
  return (
    <RendererProvider renderer={renderer}>
      <SSRProvider>
        <Shell>{children}</Shell>
      </SSRProvider>
    </RendererProvider>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  const styles = useStyles()
  // GitHub Pages adds a trailing slash
  const pathname = usePathname().replace(/(.)\/$/, "$1")
  const [themeName, setTheme] = useFluentTheme()
  const themeId = useId()
  return (
    <FluentProvider
      theme={fluentThemes[themeName].theme}
      data-theme={themeName}
      className={styles.app}
    >
      <aside aria-label="Playground" className={styles.side}>
        <Link
          href="/fluent"
          className={mergeClasses(styles.link, styles.title)}
        >
          Fluent UI preview
        </Link>
        <nav aria-label="Examples">
          <ul className={styles.list}>
            {examples
              .filter(({ slug }) => isFluentSlug(slug))
              .map(({ slug, title }) => {
                const href = `/fluent/examples/${slug}`
                const current = pathname === href
                return (
                  <li key={slug}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={mergeClasses(
                        styles.link,
                        current && styles.current
                      )}
                    >
                      {title}
                    </Link>
                  </li>
                )
              })}
          </ul>
        </nav>
        <Link href="/" className={styles.link}>
          All shadcn examples
        </Link>
        <div className={styles.theme}>
          <Label htmlFor={themeId}>Theme</Label>
          <Select
            id={themeId}
            value={themeName}
            onChange={(_, { value }) => setTheme(value as FluentThemeName)}
          >
            {Object.entries(fluentThemes).map(([name, { label }]) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </aside>
      <main className={styles.main}>{children}</main>
    </FluentProvider>
  )
}
