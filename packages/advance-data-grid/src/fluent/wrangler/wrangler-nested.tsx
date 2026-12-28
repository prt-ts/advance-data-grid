"use client"

import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import { ChevronRight12Regular } from "@fluentui/react-icons"
import { Fragment } from "react"

import { DataGrid } from "@/fluent/data-grid"
import { renderContent } from "@/fluent/wrangler/wrangler-grid"
import { inert } from "@/lib/inert"
import {
  useNestedGrid,
  type WranglerNestedModel,
} from "@/shared/wrangler/use-wrangler-nested"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const line = `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`

const useStyles = makeStyles({
  overlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    backgroundColor: tokens.colorNeutralBackground1,
  },
  path: {
    display: "flex",
    flexShrink: 0,
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingInline: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
    borderBottom: line,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  crumb: { minWidth: 0 },
  separator: {
    color: tokens.colorNeutralForeground3,
    ":dir(rtl)": { transform: "rotate(180deg)" },
  },
  levels: { position: "relative", flexGrow: 1, flexBasis: 0, minHeight: 0 },
  level: { position: "absolute", inset: 0 },
  hidden: { visibility: "hidden" },
  grid: { height: "100%", borderRadius: 0 },
})

function NestedGrid({ value, label }: { value: object; label: string }) {
  const styles = useStyles()
  const { data, columns } = useNestedGrid(value, renderContent)
  return (
    <DataGrid
      aria-label={label}
      data={data}
      columns={columns}
      className={styles.grid}
      animate={false}
    />
  )
}

/** The open objects and lists, over the wrangler; only for viewing. */
export function WranglerNested({ nested }: { nested: WranglerNestedModel }) {
  const styles = useStyles()
  const { text, sheetName } = useWrangler()
  const { levels, goTo, containerRef } = nested
  return (
    <div
      ref={containerRef}
      data-slot="data-wrangler-nested"
      className={styles.overlay}
    >
      <nav aria-label={text.nestedPath} className={styles.path}>
        {[sheetName, ...levels.map((level) => level.name)].map(
          (name, depth) => (
            <Fragment key={depth}>
              {depth ? (
                <ChevronRight12Regular
                  aria-hidden
                  className={styles.separator}
                />
              ) : null}
              <Button
                appearance="subtle"
                size="small"
                className={styles.crumb}
                aria-current={depth === levels.length ? "page" : undefined}
                onClick={() => goTo(depth)}
              >
                {name}
              </Button>
            </Fragment>
          )
        )}
      </nav>
      <div className={styles.levels}>
        {levels.map((level, index) => {
          const hidden = index < levels.length - 1
          return (
            // kept while a deeper one is open, so it comes back as it was
            <div
              key={index}
              data-level={index + 1}
              inert={hidden ? inert : undefined}
              className={mergeClasses(styles.level, hidden && styles.hidden)}
            >
              <NestedGrid value={level.value} label={level.name} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
