"use client"

import { Button, makeStyles, tokens } from "@fluentui/react-components"
import {
  ArrowDown16Regular,
  ArrowUp16Regular,
  ChevronRight12Regular,
  TableAdd16Regular,
} from "@fluentui/react-icons"
import { Fragment } from "react"

import type { WranglerNestedModel } from "@/shared/wrangler/use-wrangler-nested"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const useStyles = makeStyles({
  bar: {
    display: "flex",
    flexShrink: 0,
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingInline: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  path: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  crumb: { minWidth: 0 },
  current: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    paddingInline: tokens.spacingHorizontalS,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  separator: {
    color: tokens.colorNeutralForeground3,
    ":dir(rtl)": { transform: "rotate(180deg)" },
  },
  end: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    marginInlineStart: "auto",
  },
})

/** The way to the opened object or list, and to the ones above and below it. */
export function WranglerPath({ nested }: { nested: WranglerNestedModel }) {
  const styles = useStyles()
  const { text, rootName } = useWrangler()
  const { levels, goTo, previous, next, openAsSheet } = nested
  return (
    <div data-slot="data-wrangler-path" className={styles.bar}>
      <nav aria-label={text.nestedPath} className={styles.path}>
        {[rootName, ...levels.map((level) => level.name)].map((name, depth) => (
          <Fragment key={depth}>
            {depth ? (
              <ChevronRight12Regular aria-hidden className={styles.separator} />
            ) : null}
            {depth === levels.length ? (
              <span
                aria-current="page"
                // says where Previous and Next went
                aria-live="polite"
                className={styles.current}
              >
                {name}
              </span>
            ) : (
              <Button
                appearance="subtle"
                size="small"
                className={styles.crumb}
                onClick={() => goTo(depth)}
              >
                {name}
              </Button>
            )}
          </Fragment>
        ))}
      </nav>
      <div className={styles.end}>
        {[
          {
            label: text.previousNested,
            go: previous,
            icon: <ArrowUp16Regular />,
          },
          { label: text.nextNested, go: next, icon: <ArrowDown16Regular /> },
        ].map(({ label, go, icon }) => (
          <Button
            key={label}
            appearance="subtle"
            size="small"
            icon={icon}
            title={label}
            aria-label={label}
            // keeps focus at the last one
            disabledFocusable={!go}
            onClick={go}
          />
        ))}
        {openAsSheet ? (
          <Button
            appearance="subtle"
            size="small"
            icon={<TableAdd16Regular />}
            onClick={openAsSheet}
          >
            {text.nestedSheet}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
