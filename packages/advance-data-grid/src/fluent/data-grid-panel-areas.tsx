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
  Autosum16Regular,
  Dismiss12Regular,
  LayoutColumnThree16Regular,
  LayoutRowThree16Regular,
  ReOrderDotsVertical16Regular,
} from "@fluentui/react-icons"

import {
  useAreaChip,
  usePanelArea,
  type AnyColumn,
  type AnyGrid,
  type PanelArea,
} from "@/shared/panel-areas"

const useStyles = makeStyles({
  section: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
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
    fontSize: "inherit",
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
    "&[data-over]": {
      border: `${tokens.strokeWidthThin} dashed ${tokens.colorCompoundBrandStroke}`,
    },
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: "56px",
    paddingBottom: 0,
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
  },
  emptyText: {
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  chip: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingInline: tokens.spacingHorizontalXS,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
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
  aggregation: { flexShrink: 0 },
  remove: { flexShrink: 0 },
})

export const areaIcons = {
  rows: LayoutRowThree16Regular,
  columns: LayoutColumnThree16Regular,
  values: Autosum16Regular,
  aggregations: Autosum16Regular,
}

export function AreaList({ grid, area }: { grid: AnyGrid; area: PanelArea }) {
  const styles = useStyles()
  const { label, sortable, listProps, columns, emptyText } = usePanelArea(
    grid,
    area
  )
  const Icon = areaIcons[area]
  return (
    <div data-slot="data-grid-panel-section" className={styles.section}>
      <h3 className={styles.heading}>
        <Icon />
        {label}
      </h3>
      <SortableContext {...sortable}>
        <ul
          {...listProps}
          className={mergeClasses(
            styles.list,
            emptyText !== undefined && styles.empty
          )}
        >
          {columns.map((column) => (
            <AreaChip key={column.id} grid={grid} area={area} column={column} />
          ))}
          {emptyText === undefined ? null : (
            <li aria-hidden className={styles.emptyText}>
              {emptyText}
            </li>
          )}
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
  } = useAreaChip(grid, area, column)
  return (
    <li
      {...chipProps}
      className={mergeClasses(styles.chip, isDragging && styles.dragging)}
    >
      <Button
        {...handleProps}
        role="button"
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
          className={styles.aggregation}
          value={aggregation.value}
          onChange={(_, { value }) => aggregation.onChange(value)}
          onPointerDown={aggregation.onPointerDown}
        >
          {aggregation.options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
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
