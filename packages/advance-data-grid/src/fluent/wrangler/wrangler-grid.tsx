"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import { useCallback, useId } from "react"

import { DataGridBody } from "@/fluent/data-grid-body"
import { DataGridCell } from "@/fluent/data-grid-cell"
import { DataGridHeader, DataGridHeaderCell } from "@/fluent/data-grid-header"
import { DataGridRoot } from "@/fluent/data-grid-root"
import { DataGridRow } from "@/fluent/data-grid-row"
import { WranglerDistribution } from "@/fluent/wrangler/wrangler-distribution"
import type { GridCell, GridHeader, GridRow } from "@/headless/features"
import type {
  WranglerDiffColumn,
  WranglerDiffRow,
} from "@/shared/wrangler/diff"
import {
  useWranglerGrid,
  useWranglerHeader,
  WranglerShowChange,
  type WranglerCellContent,
} from "@/shared/wrangler/use-wrangler-grid"
import { useWrangler } from "@/shared/wrangler/wrangler-context"

const useStyles = makeStyles({
  root: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 0,
    border: "none",
    borderRadius: 0,
    ":focus-visible": {
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  added: {
    backgroundColor: tokens.colorStatusSuccessBackground1,
    color: tokens.colorStatusSuccessForeground1,
  },
  removed: {
    backgroundColor: tokens.colorStatusDangerBackground1,
    color: tokens.colorStatusDangerForeground1,
  },
  changed: {
    backgroundColor: tokens.colorStatusWarningBackground1,
    color: tokens.colorStatusWarningForeground1,
  },
  truncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  missing: { fontStyle: "italic" },
  missingColor: { color: tokens.colorNeutralForeground3 },
  inserted: { textDecorationLine: "none" },
  number: {
    justifyContent: "flex-end",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  headerCell: {
    alignItems: "flex-start",
    paddingBlock: tokens.spacingVerticalS,
    '& [data-slot="data-grid-column-menu-button"]': {
      position: "absolute",
      insetInlineEnd: tokens.spacingHorizontalXS,
      top: tokens.spacingVerticalXS,
      backgroundColor: tokens.colorNeutralBackground2,
    },
  },
  headerContent: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexBasis: 0,
    gap: tokens.spacingVerticalXS,
    minWidth: 0,
    height: "100%",
    textAlign: "start",
    fontWeight: tokens.fontWeightRegular,
  },
  name: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalSNudge,
    minWidth: 0,
    margin: 0,
    padding: 0,
    border: "none",
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "start",
    cursor: "pointer",
    outlineStyle: "none",
    ":hover": { textDecorationLine: "underline" },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  selected: { textDecorationLine: "underline" },
  typeMark: {
    flexShrink: 0,
    color: tokens.colorNeutralForeground2,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase100,
  },
  nameText: { fontWeight: tokens.fontWeightSemibold },
  badge: {
    flexShrink: 0,
    paddingInline: tokens.spacingHorizontalXS,
    borderRadius: tokens.borderRadiusSmall,
    fontSize: tokens.fontSizeBase100,
  },
  statistics: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  distribution: { flexGrow: 1, flexBasis: 0, minHeight: 0 },
})

function Value({
  value,
  highlighted = false,
}: {
  value: string | null
  highlighted?: boolean
}) {
  const styles = useStyles()
  const { text } = useWrangler()
  return value === null ? (
    <span
      className={mergeClasses(
        styles.missing,
        !highlighted && styles.missingColor
      )}
    >
      {text.missingValue}
    </span>
  ) : (
    value
  )
}

function CellContent({ content }: { content: WranglerCellContent }) {
  const styles = useStyles()
  if (content.kind === "change") {
    return (
      <span className={styles.truncate}>
        <del>
          <Value value={content.before} highlighted />
        </del>{" "}
        <ins className={styles.inserted}>
          <Value value={content.after} highlighted />
        </ins>
      </span>
    )
  }
  const Element = content.removed ? "del" : "span"
  return (
    <Element className={styles.truncate}>
      <Value value={content.value} highlighted={content.removed} />
    </Element>
  )
}

const renderContent = (content: WranglerCellContent) => (
  <CellContent content={content} />
)

function HeaderContent({ column }: { column: WranglerDiffColumn }) {
  const styles = useStyles()
  const header = useWranglerHeader(column)
  return (
    <div className={styles.headerContent}>
      <button
        type="button"
        tabIndex={-1}
        aria-pressed={header.selected}
        className={mergeClasses(
          styles.name,
          header.selected && styles.selected
        )}
        onClick={header.toggle}
      >
        <span aria-hidden title={header.typeName} className={styles.typeMark}>
          {header.typeMark}
        </span>
        <span className={mergeClasses(styles.truncate, styles.nameText)}>
          {column.name}
        </span>
        {column.change ? (
          <span className={mergeClasses(styles.badge, styles[column.change])}>
            {header.changeName}
          </span>
        ) : null}
      </button>
      <span className={mergeClasses(styles.truncate, styles.statistics)}>
        {header.statistics}
      </span>
      <WranglerDistribution
        column={header.values}
        className={styles.distribution}
      />
    </div>
  )
}

export function WranglerGrid({ label }: { label: string }) {
  const styles = useStyles()
  const id = useId()
  const { grid, getColumn, getCell } = useWranglerGrid(renderContent)

  const renderHeader = (header: GridHeader<WranglerDiffRow>) => {
    const column = getColumn(header.column)
    if (!column) return null
    const labelId = `${id}-${header.index}`
    return (
      <DataGridHeaderCell
        header={header}
        aria-labelledby={labelId}
        className={styles.headerCell}
      >
        <span id={labelId} hidden>
          {column.name}
        </span>
        <HeaderContent column={column} />
      </DataGridHeaderCell>
    )
  }
  const renderCell = useCallback(
    (cell: GridCell<WranglerDiffRow>) => {
      const { isNumber, change } = getCell(cell)
      return (
        <DataGridCell
          cell={cell}
          data-change={change}
          className={mergeClasses(
            isNumber && styles.number,
            change && styles[change]
          )}
        />
      )
    },
    [getCell, styles]
  )
  const renderRow = useCallback(
    (row: GridRow<WranglerDiffRow>) => (
      <DataGridRow row={row}>{renderCell}</DataGridRow>
    ),
    [renderCell]
  )

  return (
    <DataGridRoot
      grid={grid}
      aria-label={label}
      className={styles.root}
      headerHeight={104}
      animate={false}
    >
      <WranglerShowChange />
      <DataGridHeader<WranglerDiffRow>>{renderHeader}</DataGridHeader>
      <DataGridBody<WranglerDiffRow> cellMenu={null}>{renderRow}</DataGridBody>
    </DataGridRoot>
  )
}
