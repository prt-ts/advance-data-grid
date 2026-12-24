"use client"

import { DndContext, DragOverlay } from "@dnd-kit/core"
import {
  Button,
  Checkbox,
  makeStyles,
  mergeClasses,
  ToggleButton,
  tokens,
} from "@fluentui/react-components"
import { ReOrderDotsVertical16Regular } from "@fluentui/react-icons"
import { Subscribe, type RowData } from "@tanstack/react-table"

import {
  pivotAreas,
  selectPivotPanelState,
  usePivotField,
  usePivotFields,
  usePivotPanel,
  type AnyColumn,
  type AnyGrid,
  type DataGridPivotPanelProps,
} from "@/shared/panel-areas"
import { areaIcons, AreaList } from "@/fluent/data-grid-panel-areas"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridPivotPanelProps } from "@/shared/panel-areas"

const useStyles = makeStyles({
  panel: {
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  mode: { flexShrink: 0, paddingBlock: tokens.spacingVerticalXS },
  modeLabel: { fontWeight: tokens.fontWeightSemibold },
  areas: { display: "flex", flexDirection: "column", minHeight: 0 },
  dragged: {
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow8,
  },
  fields: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
    paddingBlock: tokens.spacingVerticalMNudge,
    paddingInline: tokens.spacingHorizontalM,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  heading: {
    margin: 0,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
  },
  list: { margin: 0, padding: 0, listStyleType: "none" },
  field: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
  },
  dragging: { opacity: 0.5 },
  handle: { flexShrink: 0, cursor: "grab", touchAction: "none" },
  label: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  toggle: { flexShrink: 0 },
})

/** Builds a pivot: drag columns into row groups, column labels and values, and pick each value's Aggregation. */
export const DataGridPivotPanel = forwardRef(function DataGridPivotPanel<
  TData extends RowData = RowData,
>({ grid: typedGrid, className, ...props }: DataGridPivotPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  return (
    <div
      data-slot="data-grid-pivot-panel"
      className={mergeClasses(useStyles().panel, className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={selectPivotPanelState}>
        {() => <PivotPanelContent grid={grid} />}
      </Subscribe>
    </div>
  )
})

function PivotPanelContent({ grid }: { grid: AnyGrid }) {
  const styles = useStyles()
  const text = grid.getText()
  const { columns, dndProps, draggedLabel, onKeyDown } = usePivotPanel(grid)
  return (
    <>
      <Checkbox
        className={styles.mode}
        label={<span className={styles.modeLabel}>{text.pivotPanelMode}</span>}
        checked={grid.getIsPivotMode()}
        onChange={(_, { checked }) => grid.togglePivotMode(checked === true)}
      />
      <DndContext {...dndProps}>
        <div className={styles.areas} onKeyDown={onKeyDown}>
          <FieldList grid={grid} columns={columns} />
          {pivotAreas.map((area) => (
            <AreaList key={area} grid={grid} area={area} />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {draggedLabel === undefined ? null : (
            <div className={styles.dragged}>{draggedLabel}</div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  )
}

function FieldList({ grid, columns }: { grid: AnyGrid; columns: AnyColumn[] }) {
  const styles = useStyles()
  const { label, listProps } = usePivotFields(grid)
  return (
    <div className={styles.fields}>
      <h3 className={styles.heading}>{label}</h3>
      <ul {...listProps} className={styles.list}>
        {columns.map((column) => (
          <FieldItem key={column.id} grid={grid} column={column} />
        ))}
      </ul>
    </div>
  )
}

function FieldItem({ grid, column }: { grid: AnyGrid; column: AnyColumn }) {
  const styles = useStyles()
  const { label, isDragging, fieldProps, handleProps, toggles } = usePivotField(
    grid,
    column
  )
  return (
    <li
      {...fieldProps}
      className={mergeClasses(styles.field, isDragging && styles.dragging)}
    >
      <Button
        {...handleProps}
        appearance="transparent"
        size="small"
        icon={<ReOrderDotsVertical16Regular />}
        className={styles.handle}
      />
      <span className={styles.label}>{label}</span>
      {toggles.map(({ area, toggleProps }) => {
        const Icon = areaIcons[area]
        return (
          <ToggleButton
            key={area}
            {...toggleProps}
            checked={toggleProps["aria-pressed"]}
            appearance="subtle"
            size="small"
            icon={<Icon />}
            className={styles.toggle}
          />
        )
      })}
    </li>
  )
}
