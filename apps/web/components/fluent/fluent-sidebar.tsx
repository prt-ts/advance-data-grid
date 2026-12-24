"use client"

import {
  Label,
  makeStyles,
  mergeClasses,
  SearchBox,
  Select,
  tokens,
} from "@fluentui/react-components"
import {
  BroomRegular,
  ChevronDownRegular,
  ChevronRightRegular,
  ColumnTripleRegular,
  DataBarVerticalRegular,
  EditRegular,
  FilterRegular,
  FolderListRegular,
  GridRegular,
  LocalLanguageRegular,
  SelectObjectRegular,
  ServerRegular,
  TableRegular,
  TextAlignJustifyRegular,
  type FluentIcon,
} from "@fluentui/react-icons"
import Link from "next/link"
import { useId } from "react"

import { exampleHref } from "@/components/fluent/example-href"
import { fluentThemes, type FluentThemeName } from "@/components/fluent/theme"
import type { ExampleGroup } from "@/examples/registry"
import { useExampleNav } from "@/hooks/use-example-nav"

const groupIcons: Record<ExampleGroup, FluentIcon> = {
  Basics: TableRegular,
  "Data cleaning": BroomRegular,
  Columns: ColumnTripleRegular,
  Rows: TextAlignJustifyRegular,
  Cells: GridRegular,
  "Sorting and filtering": FilterRegular,
  "Selection and ranges": SelectObjectRegular,
  Editing: EditRegular,
  "Grouping and pivot": FolderListRegular,
  "Server data": ServerRegular,
  "Export and charts": DataBarVerticalRegular,
  "Layout and language": LocalLanguageRegular,
}

const focus = {
  outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
  outlineOffset: `calc(-1 * ${tokens.strokeWidthThick})`,
} as const

const useStyles = makeStyles({
  sidebar: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    backgroundColor: tokens.colorNeutralBackground2,
  },
  top: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingHorizontalS,
  },
  home: {
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: "none",
    ":focus-visible": focus,
  },
  nav: {
    flexGrow: 1,
    minHeight: 0,
    padding: `0 ${tokens.spacingHorizontalS}`,
    overflowY: "auto",
  },
  group: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    boxSizing: "border-box",
    width: "100%",
    padding: `${tokens.spacingVerticalSNudge} ${tokens.spacingHorizontalS}`,
    border: "none",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: "transparent",
    color: tokens.colorNeutralForeground1,
    font: "inherit",
    fontWeight: tokens.fontWeightSemibold,
    textAlign: "start",
    cursor: "pointer",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground2Hover,
      color: tokens.colorNeutralForeground1Hover,
    },
    ":focus-visible": focus,
  },
  groupName: { flexGrow: 1 },
  count: {
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightRegular,
  },
  list: {
    margin: 0,
    marginInlineStart: tokens.spacingHorizontalL,
    padding: 0,
    paddingInlineStart: tokens.spacingHorizontalS,
    borderInlineStartWidth: tokens.strokeWidthThin,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: tokens.colorNeutralStroke2,
    listStyleType: "none",
  },
  link: {
    display: "block",
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground2,
    textDecorationLine: "none",
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground2Hover,
      color: tokens.colorNeutralForeground2Hover,
    },
    ":focus-visible": focus,
  },
  current: {
    backgroundColor: tokens.colorNeutralBackground2Selected,
    color: tokens.colorNeutralForeground2Selected,
    fontWeight: tokens.fontWeightSemibold,
  },
  none: { padding: tokens.spacingHorizontalS, margin: 0 },
  theme: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingHorizontalS,
  },
  themeSelect: { flexGrow: 1 },
})

export function FluentSidebar({
  theme,
  onThemeChange,
  onNavigate,
}: {
  theme: FluentThemeName
  onThemeChange: (theme: FluentThemeName) => void
  onNavigate: () => void
}) {
  const styles = useStyles()
  const id = useId()
  const {
    query,
    setQuery,
    groups,
    toggleGroup,
    openFirstMatch,
    currentSlug,
    currentGroup,
  } = useExampleNav("/fluent/examples", onNavigate)
  return (
    <div className={styles.sidebar}>
      <div className={styles.top}>
        <Link href="/fluent" onClick={onNavigate} className={styles.home}>
          @prt-ts/advance-data-grid
        </Link>
        <SearchBox
          aria-label="Filter examples"
          placeholder="Filter examples…"
          value={query}
          onChange={(_, { value }) => setQuery(value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && openFirstMatch()) {
              event.preventDefault()
            }
          }}
        />
      </div>
      <nav aria-label="Examples" className={styles.nav}>
        {groups.map(({ group, open, examples }) => {
          const Icon = groupIcons[group]
          const Chevron = open ? ChevronDownRegular : ChevronRightRegular
          const listId = `${id}-${group.replaceAll(" ", "-")}`
          return (
            <div key={group}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={open ? listId : undefined}
                className={mergeClasses(
                  styles.group,
                  // a closed group still shows that the current example is in it
                  !open && group === currentGroup && styles.current
                )}
                onClick={() => toggleGroup(group, !open)}
              >
                <Icon aria-hidden fontSize={16} />
                <span className={styles.groupName}>{group}</span>
                <span aria-hidden className={styles.count}>
                  {examples.length}
                </span>
                <Chevron aria-hidden fontSize={16} />
              </button>
              {open && (
                <ul id={listId} className={styles.list}>
                  {examples.map(({ slug, title }) => {
                    const current = slug === currentSlug
                    return (
                      <li key={slug}>
                        <Link
                          href={exampleHref(slug)}
                          aria-current={current ? "page" : undefined}
                          onClick={onNavigate}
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
              )}
            </div>
          )
        })}
        {groups.length === 0 && (
          <p className={styles.none}>No examples match “{query.trim()}”.</p>
        )}
      </nav>
      <div className={styles.theme}>
        <Label htmlFor={`${id}-theme`}>Theme</Label>
        <Select
          id={`${id}-theme`}
          size="small"
          className={styles.themeSelect}
          value={theme}
          onChange={(_, { value }) => onThemeChange(value as FluentThemeName)}
        >
          {Object.entries(fluentThemes).map(([name, { label }]) => (
            <option key={name} value={name}>
              {label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  )
}
