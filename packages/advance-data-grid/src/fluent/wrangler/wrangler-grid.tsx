"use client"

import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"
import { useCallback, useId, type KeyboardEventHandler } from "react"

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
  rowNumberColumnId,
  useWranglerHeader,
  WranglerColumnSync,
  type WranglerCellContent,
  type WranglerGridModel,
} from "@/shared/wrangler/use-wrangler-grid"
import { useNestedButton } from "@/shared/wrangler/use-wrangler-nested"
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
  rowNumber: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  nested: {
    maxWidth: "100%",
    border: "none",
    padding: 0,
    backgroundColor: "transparent",
    color: tokens.colorBrandForegroundLink,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    cursor: "pointer",
    ":hover": { textDecorationLine: "underline" },
  },
  struck: { textDecorationLine: "line-through" },
  missing: { fontStyle: "italic" },
  missingColor: { color: tokens.colorNeutralForeground3 },
  inserted: { textDecorationLine: "none" },
  number: {
    justifyContent: "flex-end",
    textAlign: "end",
    fontVariantNumeric: "tabular-nums",
  },
  headerCell: {
    '& [data-slot="data-grid-column-menu-button"]': {
      position: "absolute",
      insetInlineEnd: tokens.spacingHorizontalXS,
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
    justifyContent: "center",
    textAlign: "start",
    fontWeight: tokens.fontWeightRegular,
  },
  name: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalSNudge,
    minWidth: 0,
  },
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
  withCharts: {
    boxSizing: "border-box",
    paddingBlock: tokens.spacingVerticalS,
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

function CellContent({
  content,
}: {
  content: Exclude<WranglerCellContent, { kind: "nested" }>
}) {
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

function NestedCell({
  content,
}: {
  content: Extract<WranglerCellContent, { kind: "nested" }>
}) {
  const styles = useStyles()
  const { summary, buttonProps } = useNestedButton(content.cell)
  return (
    <button
      {...buttonProps}
      className={mergeClasses(
        styles.truncate,
        styles.nested,
        content.removed && styles.struck
      )}
    >
      {summary}
    </button>
  )
}

export const renderContent = (content: WranglerCellContent) =>
  content.kind === "nested" ? (
    <NestedCell content={content} />
  ) : (
    <CellContent content={content} />
  )

function HeaderContent({ column }: { column: WranglerDiffColumn }) {
  const styles = useStyles()
  const header = useWranglerHeader(column)
  return (
    <div
      className={mergeClasses(
        styles.headerContent,
        header.showCharts && styles.withCharts
      )}
    >
      <div className={styles.name}>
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
      </div>
      {header.showCharts ? (
        <>
          <span className={mergeClasses(styles.truncate, styles.statistics)}>
            {header.statistics}
          </span>
          <WranglerDistribution
            column={header.values}
            className={styles.distribution}
          />
        </>
      ) : null}
    </div>
  )
}

export function WranglerGrid({
  label,
  model: { grid, getColumn, getCell, syncedColumnRef },
  onKeyDown,
}: {
  label: string
  model: WranglerGridModel
  onKeyDown: KeyboardEventHandler<HTMLElement>
}) {
  const styles = useStyles()
  const id = useId()
  const { charts } = useWrangler().layout.parts

  const renderHeader = (header: GridHeader<WranglerDiffRow>) => {
    const column = getColumn(header.column)
    if (!column) return <DataGridHeaderCell header={header} />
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
      const { isNumber, change, style } = getCell(cell)
      return (
        <DataGridCell
          cell={cell}
          data-change={change}
          // what a preview changes shows in the change's own color
          style={change ? undefined : style}
          className={mergeClasses(
            (isNumber || cell.column.id === rowNumberColumnId) && styles.number,
            cell.column.id === rowNumberColumnId && styles.rowNumber,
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
      headerHeight={charts ? 104 : undefined}
      animate={false}
      onKeyDown={onKeyDown}
    >
      <WranglerColumnSync syncedColumnRef={syncedColumnRef} />
      <DataGridHeader<WranglerDiffRow>>{renderHeader}</DataGridHeader>
      <DataGridBody<WranglerDiffRow>>{renderRow}</DataGridBody>
    </DataGridRoot>
  )
}
