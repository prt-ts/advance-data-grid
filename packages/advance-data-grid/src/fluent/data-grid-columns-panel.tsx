"use client"

import { DndContext, DragOverlay } from "@dnd-kit/core"
import { SortableContext } from "@dnd-kit/sortable"
import {
  Button,
  Checkbox,
  Input,
  makeStyles,
  mergeClasses,
  Switch,
  tokens,
} from "@fluentui/react-components"
import {
  ChevronDown16Regular,
  ReOrderDotsVertical16Regular,
} from "@fluentui/react-icons"
import { Subscribe, type RowData } from "@tanstack/react-table"
import { useId, type ComponentProps } from "react"

import type { DataGridInstance } from "@/headless/features"
import { AreaList } from "@/fluent/data-grid-panel-areas"
import type { AnyGrid } from "@/shared/panel-areas"
import {
  columnsPanelState,
  useColumnsPanel,
  useColumnsPanelItem,
  type ColumnsPanelItemProps,
} from "@/shared/use-columns-panel"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  panel: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 0,
  },
  content: { overflowY: "auto" },
  pivotMode: {
    flexShrink: 0,
    paddingBlock: tokens.spacingVerticalXS,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  tools: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    gap: tokens.spacingHorizontalXS,
    paddingTop: tokens.spacingVerticalM,
    paddingBottom: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
  },
  search: { flexGrow: 1, minWidth: 0 },
  list: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: "160px",
    overflowY: "auto",
    margin: 0,
    paddingTop: 0,
    paddingBottom: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
    listStyleType: "none",
  },
  noMatches: {
    flexGrow: 1,
    margin: 0,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    color: tokens.colorNeutralForeground3,
  },
  item: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    height: "32px",
    gap: tokens.spacingHorizontalXS,
  },
  dragging: { opacity: 0.5 },
  spacer: { width: "24px", flexShrink: 0 },
  toggle: { flexShrink: 0 },
  collapsed: { transform: "rotate(-90deg)" },
  collapsedRtl: { transform: "rotate(90deg)" },
  checkbox: { flexShrink: 0 },
  handle: {
    flexShrink: 0,
    cursor: "grab",
    touchAction: "none",
    ":disabled": { visibility: "hidden" },
  },
  label: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  clickable: { cursor: "pointer" },
  overlay: {
    display: "flex",
    alignItems: "center",
    boxSizing: "border-box",
    width: "fit-content",
    height: "32px",
    gap: tokens.spacingHorizontalXS,
    paddingInlineStart: tokens.spacingHorizontalXS,
    paddingInlineEnd: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow8,
  },
})

export interface DataGridColumnsPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
  /** Shows the Pivot Mode switch and the row group and value lists under the columns (default true). */
  grouping?: boolean
}

/** Lists every column to search, show or hide, and drag into a new order or into row groups and values. */
export const DataGridColumnsPanel = forwardRef(function DataGridColumnsPanel<
  TData extends RowData = RowData,
>({
  grid: typedGrid,
  grouping = true,
  className,
  ...props
}: DataGridColumnsPanelProps<TData>) {
  const grid = typedGrid as unknown as AnyGrid
  return (
    <div
      data-slot="data-grid-columns-panel"
      className={mergeClasses(useStyles().panel, className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={columnsPanelState}>
        {() => <ColumnsPanelContent grid={grid} grouping={grouping} />}
      </Subscribe>
    </div>
  )
})

function ColumnsPanelContent({
  grid,
  grouping,
}: {
  grid: AnyGrid
  grouping: boolean
}) {
  const styles = useStyles()
  const panel = useColumnsPanel(grid, grouping)
  const { pivotMode, toggleGroups, toggleAll, search } = panel
  const rtl = grid.getDirection() === "rtl"
  return (
    <DndContext {...panel.dndProps}>
      <div
        className={mergeClasses(styles.panel, styles.content)}
        onKeyDown={panel.onKeyDown}
      >
        {pivotMode ? (
          <div className={styles.pivotMode}>
            <Switch
              label={pivotMode.label}
              checked={pivotMode.checked}
              onChange={(_, { checked }) => pivotMode.onChange(checked)}
            />
          </div>
        ) : null}
        <div className={styles.tools}>
          {toggleGroups ? <GroupToggle {...toggleGroups} rtl={rtl} /> : null}
          {toggleAll ? <PanelCheckbox {...toggleAll} /> : null}
          <Input
            type="search"
            aria-label={search.label}
            placeholder={search.label}
            className={styles.search}
            value={search.value}
            onChange={(_, { value }) => search.onChange(value)}
          />
        </div>
        {panel.items.length ? (
          <SortableContext {...panel.sortable}>
            <ul aria-label={panel.listLabel} className={styles.list}>
              {panel.items.map((item) => (
                <ColumnItem key={item.row.key} {...item} />
              ))}
            </ul>
          </SortableContext>
        ) : (
          <p className={styles.noMatches}>{panel.noMatches}</p>
        )}
        {panel.areas.map((area) => (
          <AreaList key={area} grid={grid} area={area} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {panel.draggedLabel === undefined ? null : (
          <div className={styles.overlay}>
            <ReOrderDotsVertical16Regular />
            {panel.draggedLabel}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

function GroupToggle({
  label,
  expanded,
  onToggle,
  rtl,
}: {
  label: string
  expanded: boolean
  onToggle: () => void
  rtl: boolean
}) {
  const styles = useStyles()
  return (
    <Button
      appearance="transparent"
      size="small"
      aria-label={label}
      aria-expanded={expanded}
      className={styles.toggle}
      icon={
        <ChevronDown16Regular
          className={mergeClasses(
            !expanded && (rtl ? styles.collapsedRtl : styles.collapsed)
          )}
        />
      }
      onClick={onToggle}
    />
  )
}

function ColumnItem(props: ColumnsPanelItemProps) {
  const styles = useStyles()
  const id = useId()
  const {
    label,
    isDragging,
    itemProps,
    toggle,
    needsSpacer,
    checkbox,
    handleProps,
  } = useColumnsPanelItem(props)
  return (
    <li
      {...itemProps}
      className={mergeClasses(styles.item, isDragging && styles.dragging)}
    >
      {toggle ? (
        <GroupToggle {...toggle} rtl={props.grid.getDirection() === "rtl"} />
      ) : needsSpacer ? (
        <span aria-hidden className={styles.spacer} />
      ) : null}
      <PanelCheckbox id={id} label={label} {...checkbox} />
      <Button
        {...handleProps}
        role="button"
        appearance="transparent"
        size="small"
        icon={<ReOrderDotsVertical16Regular />}
        className={styles.handle}
      />
      <label
        htmlFor={id}
        className={mergeClasses(
          styles.label,
          !checkbox.disabled && styles.clickable
        )}
      >
        {label}
      </label>
    </li>
  )
}

function PanelCheckbox({
  id,
  label,
  checked,
  indeterminate,
  disabled,
  onChange,
}: {
  id?: string
  label: string
  checked: boolean
  indeterminate: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <Checkbox
      id={id}
      aria-label={label}
      // the native mixed state, said the way every reader hears it
      aria-checked={indeterminate ? "mixed" : undefined}
      className={useStyles().checkbox}
      checked={indeterminate ? "mixed" : checked}
      disabled={disabled}
      onChange={(_, data) => onChange(data.checked === true)}
    />
  )
}
