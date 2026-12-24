"use client"

import { SortableContext } from "@dnd-kit/sortable"
import {
  Button,
  makeStyles,
  mergeClasses,
  tokens,
} from "@fluentui/react-components"
import {
  ArrowMaximizeVertical20Regular,
  ArrowMinimizeVertical20Regular,
  Dismiss12Regular,
  TextBulletListTree16Regular,
} from "@fluentui/react-icons"

import {
  useGroupChip,
  useGroupPanel,
  type DataGridGroupPanelProps,
} from "@/shared/use-group-panel"
import { forwardRef } from "@/lib/forward-ref"

export type { DataGridGroupPanelProps } from "@/shared/use-group-panel"

const useStyles = makeStyles({
  panel: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    boxSizing: "border-box",
    minHeight: "40px",
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  over: {
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorCompoundBrandStroke}`,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  icon: { flexShrink: 0, color: tokens.colorNeutralForeground3 },
  chips: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    margin: 0,
    padding: 0,
    listStyleType: "none",
  },
  actions: {
    display: "flex",
    gap: tokens.spacingHorizontalXS,
    marginInlineStart: "auto",
  },
  empty: { color: tokens.colorNeutralForeground3 },
  chip: {
    display: "flex",
    alignItems: "center",
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  dragging: { opacity: 0.5 },
  dropBefore: {
    outline: `${tokens.strokeWidthThick} solid ${tokens.colorCompoundBrandStroke}`,
  },
  // a plain button: Fluent's would change its size while it is dragged
  drag: {
    height: "24px",
    paddingBlock: 0,
    paddingInline: tokens.spacingHorizontalS,
    border: "none",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
    cursor: "grab",
    touchAction: "none",
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
})

/** The bar where column headers are dropped to set up Row Grouping. Render it in `DataGridRoot`'s `toolbar`. */
export const DataGridGroupPanel = forwardRef(function DataGridGroupPanel({
  className,
  ref,
  ...props
}: DataGridGroupPanelProps) {
  const styles = useStyles()
  const panel = useGroupPanel(ref)
  const { grouping, columnOver } = panel
  return (
    <div
      {...panel.panelProps}
      className={mergeClasses(
        styles.panel,
        columnOver && styles.over,
        className
      )}
      {...props}
    >
      <TextBulletListTree16Regular aria-hidden className={styles.icon} />
      {grouping.length ? (
        <SortableContext {...panel.sortable}>
          <ul className={styles.chips}>
            {grouping.map((columnId) => (
              <GroupChip key={columnId} columnId={columnId} />
            ))}
          </ul>
          <span className={styles.actions}>
            <Button
              appearance="subtle"
              size="small"
              icon={<ArrowMaximizeVertical20Regular />}
              onClick={() => panel.toggleAll(true)}
            >
              {panel.expandAllLabel}
            </Button>
            <Button
              appearance="subtle"
              size="small"
              icon={<ArrowMinimizeVertical20Regular />}
              onClick={() => panel.toggleAll(false)}
            >
              {panel.collapseAllLabel}
            </Button>
          </span>
        </SortableContext>
      ) : (
        <span className={styles.empty}>{panel.emptyLabel}</span>
      )}
    </div>
  )
})

function GroupChip({ columnId }: { columnId: string }) {
  const styles = useStyles()
  const { label, isDragging, dropBefore, chipProps, dragProps, removeProps } =
    useGroupChip(columnId)
  return (
    <li
      {...chipProps}
      className={mergeClasses(
        styles.chip,
        isDragging && styles.dragging,
        dropBefore && styles.dropBefore
      )}
    >
      <button {...dragProps} className={styles.drag}>
        {label}
      </button>
      <Button
        {...removeProps}
        appearance="subtle"
        size="small"
        icon={<Dismiss12Regular />}
      />
    </li>
  )
}
