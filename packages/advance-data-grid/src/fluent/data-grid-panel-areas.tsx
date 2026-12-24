"use client"

import { SortableContext } from "@dnd-kit/sortable"
import {
  Button,
  makeStyles,
  mergeClasses,
  Select,
  tokens,
} from "@fluentui/react-components"
import {
  AutosumRegular,
  Dismiss12Regular,
  ReOrderDotsVertical16Regular,
  TextBulletListTree16Regular,
  LayoutColumnThree16Regular,
} from "@fluentui/react-icons"
import type { ReactElement } from "react"

import {
  usePanelArea,
  usePanelChip,
  type AnyColumn,
  type AnyGrid,
  type PanelArea,
} from "@/shared/panel-areas"

export const areaIcons: Record<PanelArea, ReactElement> = {
  rows: <TextBulletListTree16Regular />,
  columns: <LayoutColumnThree16Regular />,
  values: <AutosumRegular fontSize={16} />,
  aggregations: <AutosumRegular fontSize={16} />,
}

const useStyles = makeStyles({
  section: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    paddingBlock: tokens.spacingVerticalMNudge,
    paddingInline: tokens.spacingHorizontalM,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  heading: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    margin: 0,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalSNudge,
    margin: 0,
    padding: 0,
    // room under the chips to drop at the end
    paddingBottom: tokens.spacingVerticalM,
    listStyleType: "none",
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} dashed transparent`,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: "56px",
    paddingBottom: 0,
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
  },
  over: {
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorCompoundBrandStroke}`,
  },
  hint: {
    paddingInline: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  chip: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingBlock: tokens.spacingVerticalXXS,
    paddingInline: tokens.spacingHorizontalXS,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground3,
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
  remove: { flexShrink: 0 },
})

export function AreaList({ grid, area }: { grid: AnyGrid; area: PanelArea }) {
  const styles = useStyles()
  const { label, isOver, columns, empty, emptyLabel, sortable, listProps } =
    usePanelArea(grid, area)
  return (
    <div data-slot="data-grid-panel-section" className={styles.section}>
      <h3 className={styles.heading}>
        {areaIcons[area]}
        {label}
      </h3>
      <SortableContext {...sortable}>
        <ul
          {...listProps}
          className={mergeClasses(
            styles.list,
            empty && styles.empty,
            isOver && styles.over
          )}
        >
          {columns.map((column) => (
            <AreaChip key={column.id} grid={grid} area={area} column={column} />
          ))}
          {empty ? (
            <li aria-hidden className={styles.hint}>
              {emptyLabel}
            </li>
          ) : null}
        </ul>
      </SortableContext>
    </div>
  )
}

function AreaChip({
  grid,
  area,
  column,
}: {
  grid: AnyGrid
  area: PanelArea
  column: AnyColumn
}) {
  const styles = useStyles()
  const {
    label,
    isDragging,
    chipProps,
    handleProps,
    aggregation,
    removeProps,
  } = usePanelChip(grid, area, column)
  return (
    <li
      {...chipProps}
      className={mergeClasses(styles.chip, isDragging && styles.dragging)}
    >
      <Button
        {...handleProps}
        appearance="transparent"
        size="small"
        icon={<ReOrderDotsVertical16Regular />}
        className={styles.handle}
      />
      <span className={styles.label}>{label}</span>
      {aggregation ? (
        <Select
          size="small"
          aria-label={aggregation.label}
          value={aggregation.value}
          onChange={(_, { value }) => aggregation.onChange(value)}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {aggregation.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      ) : null}
      <Button
        {...removeProps}
        appearance="subtle"
        size="small"
        icon={<Dismiss12Regular />}
        className={styles.remove}
      />
    </li>
  )
}
