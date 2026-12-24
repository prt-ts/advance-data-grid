"use client"

import { DndContext, DragOverlay } from "@dnd-kit/core"
import { SortableContext } from "@dnd-kit/sortable"
import {
  Button,
  Input,
  makeStyles,
  mergeClasses,
  Tooltip,
  tokens,
} from "@fluentui/react-components"
import {
  Checkmark16Regular,
  Delete16Regular,
  Edit16Regular,
  ReOrderDotsVertical16Regular,
  Star16Filled,
  Star16Regular,
} from "@fluentui/react-icons"
import { Subscribe, type RowData } from "@tanstack/react-table"
import type { ComponentProps, FormEventHandler } from "react"

import type { DataGridInstance } from "@/headless/features"
import { tooltipContent } from "@/fluent/tooltip-content"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import {
  useViewsPanel,
  useViewsPanelItem,
  type ViewsPanel,
  type ViewsPanelItem,
} from "@/shared/use-views-panel"
import { forwardRef } from "@/lib/forward-ref"

const useStyles = makeStyles({
  panel: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    minHeight: 0,
    padding: tokens.spacingHorizontalM,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
  },
  wrap: { flexWrap: "wrap" },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  full: { width: "100%", minWidth: 0 },
  muted: { color: tokens.colorNeutralForeground3 },
  error: { margin: 0, color: tokens.colorPaletteRedForeground1 },
  small: { fontSize: tokens.fontSizeBase200 },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXXS,
    margin: 0,
    padding: 0,
    listStyleType: "none",
  },
  item: { borderRadius: tokens.borderRadiusMedium },
  // not the Selected color: High contrast needs black text and icons on that
  active: { backgroundColor: tokens.colorNeutralBackground3 },
  view: {
    display: "flex",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
    margin: 0,
    paddingBlock: tokens.spacingVerticalSNudge,
    paddingInline: tokens.spacingHorizontalS,
    border: "none",
    borderRadius: tokens.borderRadiusMedium,
    font: "inherit",
    color: "inherit",
    textAlign: "start",
    backgroundColor: "transparent",
    cursor: "pointer",
    ":hover": { backgroundColor: tokens.colorNeutralBackground3 },
    ":focus-visible": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
    },
  },
  dragging: { opacity: 0.5 },
  handle: {
    flexShrink: 0,
    marginInlineEnd: `calc(${tokens.spacingHorizontalS} * -1)`,
    cursor: "grab",
    touchAction: "none",
    ":disabled": { visibility: "hidden" },
  },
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
  pressed: { fontWeight: tokens.fontWeightSemibold },
  check: { flexShrink: 0, color: tokens.colorCompoundBrandForeground1 },
  actions: { display: "flex", flexShrink: 0 },
  hidden: { visibility: "hidden" },
  truncate: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  changed: {
    flexShrink: 0,
    marginInlineStart: "auto",
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground3,
  },
  below: {
    paddingInline: tokens.spacingHorizontalS,
    paddingBottom: tokens.spacingVerticalS,
  },
  question: { width: "100%", overflowWrap: "anywhere" },
  rename: { padding: tokens.spacingHorizontalXS },
})

export interface DataGridViewsPanelProps<
  TData extends RowData = RowData,
> extends ComponentProps<"div"> {
  grid: DataGridInstance<TData, unknown>
}

/** Saves the current layout as a view, and lists the saved views to switch to, reorder, rename and delete. */
export const DataGridViewsPanel = forwardRef(function DataGridViewsPanel<
  TData extends RowData = RowData,
>({ grid, className, ...props }: DataGridViewsPanelProps<TData>) {
  return (
    <div
      data-slot="data-grid-views-panel"
      className={mergeClasses(useStyles().panel, className)}
      {...props}
    >
      <Subscribe source={grid.store} selector={() => grid.getIsViewChanged()}>
        {() => <Views grid={grid as unknown as AnyDataGrid} />}
      </Subscribe>
    </div>
  )
})

function Views({ grid }: { grid: AnyDataGrid }) {
  const styles = useStyles()
  const panel = useViewsPanel(grid)
  return (
    <>
      {panel.form ? <NameForm {...panel.form} /> : null}
      {panel.message ? (
        <div role="status" className={styles.row}>
          <span
            className={mergeClasses(
              styles.grow,
              panel.message.retry ? styles.error : styles.muted
            )}
          >
            {panel.message.text}
          </span>
          {panel.message.retry ? (
            <Button size="small" onClick={panel.message.retry}>
              {panel.retryLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
      <DndContext {...panel.dndProps}>
        <SortableContext {...panel.sortable}>
          <ul
            aria-label={panel.listLabel}
            className={styles.list}
            onKeyDown={panel.onKeyDown}
          >
            {panel.items.map((item) => (
              <ViewItem key={item.key} item={item} panel={panel} />
            ))}
          </ul>
        </SortableContext>
        <DragOverlay dropAnimation={null}>
          {panel.draggedLabel === undefined ? null : (
            <div className={styles.overlay}>
              <ReOrderDotsVertical16Regular />
              {panel.draggedLabel}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  )
}

function ViewItem({
  item,
  panel,
}: {
  item: ViewsPanelItem
  panel: ViewsPanel
}) {
  const styles = useStyles()
  const { isDragging, itemProps, handleProps } = useViewsPanelItem(item)
  const pressed = item.buttonProps["aria-pressed"]
  return (
    <li
      {...itemProps}
      className={mergeClasses(
        styles.item,
        pressed && styles.active,
        isDragging && styles.dragging
      )}
      onKeyDown={item.onKeyDown}
    >
      {item.rename ? (
        <NameForm
          {...item.rename}
          autoFocus
          className={styles.rename}
          cancel={{ label: panel.cancelLabel, onClick: item.cancel }}
        />
      ) : (
        <div className={styles.row}>
          {handleProps ? (
            <Button
              {...handleProps}
              role="button"
              appearance="transparent"
              size="small"
              icon={<ReOrderDotsVertical16Regular />}
              className={styles.handle}
            />
          ) : null}
          <button
            {...item.buttonProps}
            className={mergeClasses(styles.view, pressed && styles.pressed)}
          >
            <Checkmark16Regular
              aria-hidden
              className={mergeClasses(styles.check, !pressed && styles.hidden)}
            />
            <span className={styles.truncate}>{item.name}</span>{" "}
            {item.changes ? (
              <span className={styles.changed}>{panel.changedLabel}</span>
            ) : null}
          </button>
          <span className={styles.actions}>
            {item.makeDefault ? (
              <IconButton
                {...item.makeDefault}
                icon={
                  item.makeDefault.pressed ? (
                    <Star16Filled className={styles.check} />
                  ) : (
                    <Star16Regular />
                  )
                }
              />
            ) : null}
            {item.actions ? (
              <>
                <IconButton {...item.actions.rename} icon={<Edit16Regular />} />
                <IconButton
                  {...item.actions.delete}
                  icon={<Delete16Regular />}
                />
              </>
            ) : null}
          </span>
        </div>
      )}
      {item.confirmDelete ? (
        <div
          role="group"
          aria-label={item.confirmDelete.question}
          className={mergeClasses(styles.row, styles.wrap, styles.below)}
        >
          <span className={styles.question}>{item.confirmDelete.question}</span>
          <Button
            autoFocus
            appearance="primary"
            size="small"
            onClick={item.confirmDelete.onClick}
          >
            {item.confirmDelete.label}
          </Button>
          <Button appearance="subtle" size="small" onClick={item.cancel}>
            {panel.cancelLabel}
          </Button>
        </div>
      ) : null}
      {item.changes && !item.rename && !item.confirmDelete ? (
        <div className={mergeClasses(styles.row, styles.wrap, styles.below)}>
          {item.changes.save ? (
            <Button size="small" onClick={item.changes.save.onClick}>
              {item.changes.save.label}
            </Button>
          ) : null}
          <Button
            appearance="subtle"
            size="small"
            onClick={item.changes.discard.onClick}
          >
            {item.changes.discard.label}
          </Button>
        </div>
      ) : null}
    </li>
  )
}

function IconButton({
  label,
  icon,
  pressed,
  onClick,
}: {
  label: string
  icon: React.ReactElement
  pressed?: boolean
  onClick: () => void
}) {
  return (
    <Tooltip relationship="label" content={tooltipContent(label)}>
      <Button
        appearance="subtle"
        size="small"
        icon={icon}
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
      />
    </Tooltip>
  )
}

function NameForm({
  inputProps,
  placeholder,
  error,
  errorId,
  disabled,
  submitLabel,
  onSubmit,
  cancel,
  autoFocus,
  className,
}: {
  inputProps: {
    value: string
    onChange: (event: { target: { value: string } }) => void
    "aria-label": string
    "aria-invalid"?: boolean
    "aria-describedby"?: string
  }
  placeholder?: string
  error?: string
  errorId: string
  disabled: boolean
  submitLabel: string
  onSubmit: FormEventHandler
  cancel?: { label: string; onClick: () => void }
  autoFocus?: boolean
  className?: string
}) {
  const styles = useStyles()
  return (
    <form
      className={mergeClasses(styles.row, styles.wrap, className)}
      onSubmit={onSubmit}
    >
      <Input
        {...inputProps}
        autoFocus={autoFocus}
        placeholder={placeholder}
        size="small"
        className={cancel ? styles.full : styles.grow}
      />
      <Button
        type="submit"
        appearance="primary"
        size="small"
        disabled={disabled}
      >
        {submitLabel}
      </Button>
      {cancel ? (
        <Button appearance="subtle" size="small" onClick={cancel.onClick}>
          {cancel.label}
        </Button>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className={mergeClasses(styles.error, styles.small, styles.full)}
        >
          {error}
        </p>
      ) : null}
    </form>
  )
}
