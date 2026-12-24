"use client"

import {
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core"
import {
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"
import { keyboardCodes } from "@/shared/panel-areas"

type RowAction = { viewId: string; kind: "rename" | "delete"; name: string }

// a view's own id can be anything, "original" included
const rowKey = (viewId: string | null) =>
  viewId === null ? "original" : `view-${viewId}`

/** The views panel: a form to save the current layout, and the views to switch to, reorder, rename and delete. */
export function useViewsPanel(grid: AnyDataGrid) {
  useSyncExternalStore(
    grid.subscribeViews,
    grid.getViewsVersion,
    grid.getViewsVersion
  )
  const text = grid.getText()
  const id = useId()
  const [name, setName] = useState("")
  const [action, setAction] = useState<RowAction | null>(null)
  const views = grid.getSavedViews()
  const active = grid.getActiveView()
  const changed = grid.getIsViewChanged()
  const canSave = grid.getCanSaveViews()
  const state = grid.getViewsState()

  const defaultView = grid.getDefaultView()

  const viewButtonId = (viewId: string | null) => `${id}-${rowKey(viewId)}`
  // the row's form closes, so its view (or the original) takes the focus
  const [focusNext, setFocusNext] = useState<{ id: string } | null>(null)
  useEffect(() => {
    if (focusNext) document.getElementById(focusNext.id)?.focus()
  }, [focusNext])
  const closeAction = (viewId: string | null) => {
    setFocusNext({ id: viewButtonId(viewId) })
    setAction(null)
  }

  const dndId = useId()
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const canMove = canSave && views.length > 1
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes,
    })
  )
  const indexOf = (key: unknown) =>
    views.findIndex(({ id }) => rowKey(id) === key)
  const place = (source: Active, over: Over | null) => ({
    view: views[indexOf(source.id)]?.name ?? "",
    position: indexOf((over ?? source).id) + 1,
    count: views.length,
  })
  const announcements: Announcements = {
    onDragStart: ({ active }) => text.viewPickedUp(place(active, null)),
    onDragOver: ({ active, over }) =>
      text[over ? "viewOver" : "viewNotOver"](place(active, over)),
    onDragEnd: ({ active, over }) =>
      text[over ? "viewMoved" : "viewNotOver"](place(active, over)),
    onDragCancel: ({ active }) => text.viewMoveCancelled(place(active, null)),
  }

  const isTaken = (value: string, except?: string) =>
    views.some(
      (view) =>
        view.id !== except &&
        view.name.toLocaleLowerCase() === value.trim().toLocaleLowerCase()
    )
  const nameField = (
    value: string,
    onChange: (value: string) => void,
    except?: string
  ) => {
    const taken = isTaken(value, except)
    return {
      errorId: `${id}-${except ?? "new"}-error`,
      error: taken ? text.viewsPanelNameTaken : undefined,
      disabled: taken || !value.trim(),
      inputProps: {
        value,
        onChange: (event: { target: { value: string } }) =>
          onChange(event.target.value),
        "aria-label": text.viewsPanelName,
        "aria-invalid": taken || undefined,
        "aria-describedby": taken
          ? `${id}-${except ?? "new"}-error`
          : undefined,
      },
    }
  }
  const submit =
    (disabled: boolean, save: () => void) => (event: FormEvent) => {
      event.preventDefault()
      if (!disabled) save()
    }

  const newName = nameField(name, setName)
  const rename =
    action?.kind === "rename"
      ? nameField(
          action.name,
          (next) => setAction({ ...action, name: next }),
          action.viewId
        )
      : undefined

  const message =
    state === "loading"
      ? { text: text.viewsLoading, retry: undefined }
      : state === "failed"
        ? { text: text.viewsLoadFailed, retry: () => grid.retryLoadingViews() }
        : grid.getViewsSaveState() === "failed"
          ? { text: text.viewsSaveFailed, retry: () => grid.retrySavingViews() }
          : undefined

  return {
    dndProps: {
      id: dndId,
      sensors,
      collisionDetection: closestCenter,
      accessibility: {
        announcements,
        screenReaderInstructions: {
          draggable: text.viewsPanelMoveInstructions,
        },
      },
      onDragStart: ({ active }: DragStartEvent) =>
        setDraggedId(String(active.id)),
      onDragCancel: () => setDraggedId(null),
      onDragEnd: ({ active, over }: DragEndEvent) => {
        setDraggedId(null)
        if (over) {
          const moved = views[indexOf(active.id)]
          if (moved) grid.moveView(moved.id, indexOf(over.id))
        }
      },
    },
    sortable: {
      items: views.map((view) => rowKey(view.id)),
      strategy: verticalListSortingStrategy,
    },
    // Escape cancels the drag, not the side panel.
    onKeyDown: (event: KeyboardEvent) => {
      if (draggedId && event.key === "Escape") event.preventDefault()
    },
    /** The dragged view's name. */
    draggedLabel: views[indexOf(draggedId)]?.name,
    message,
    retryLabel: text.viewsRetry,
    cancelLabel: text.viewsPanelCancel,
    listLabel: text.viewsPanelList,
    changedLabel: text.viewsPanelChanged,
    form: canSave
      ? {
          ...newName,
          placeholder: text.viewsPanelNamePlaceholder,
          submitLabel: text.viewsPanelSave,
          onSubmit: submit(newName.disabled, () => {
            grid.saveView(name.trim())
            setName("")
          }),
        }
      : undefined,
    items: [null, ...views].map((view) => {
      const viewId = view?.id ?? null
      const name = view?.name ?? text.viewsPanelOriginal
      const isDefault = viewId === (defaultView?.id ?? null)
      const isActive = viewId === (active?.id ?? null)
      const open = view && canSave && action?.viewId === viewId ? action : null
      return {
        key: rowKey(viewId),
        name,
        /** The original layout stays first; its row keeps the handle's place empty. */
        move: canMove
          ? { label: text.viewsPanelMove({ view: name }), disabled: !view }
          : undefined,
        buttonProps: {
          id: viewButtonId(viewId),
          type: "button",
          "aria-pressed": isActive,
          "data-slot": "data-grid-view",
          onClick: () => grid.applyView(viewId),
        } as const,
        changes:
          isActive && changed
            ? {
                save:
                  view && canSave
                    ? {
                        label: text.viewsPanelSaveChanges,
                        onClick: () => grid.updateView(),
                      }
                    : undefined,
                discard: {
                  label: text.viewsPanelDiscardChanges,
                  onClick: () => grid.applyView(viewId),
                },
              }
            : undefined,
        makeDefault:
          canSave && views.length
            ? {
                label: isDefault
                  ? text.viewsPanelIsDefault({ view: name })
                  : text.viewsPanelMakeDefault({ view: name }),
                pressed: isDefault,
                onClick: () => grid.setDefaultView(viewId),
              }
            : undefined,
        actions:
          view && canSave
            ? {
                rename: {
                  label: text.viewsPanelRename({ view: view.name }),
                  onClick: () =>
                    setAction({
                      viewId: view.id,
                      kind: "rename",
                      name: view.name,
                    }),
                },
                delete: {
                  label: text.viewsPanelDelete({ view: view.name }),
                  onClick: () =>
                    setAction({
                      viewId: view.id,
                      kind: "delete",
                      name: view.name,
                    }),
                },
              }
            : undefined,
        onKeyDown: (event: KeyboardEvent) => {
          if (event.key !== "Escape" || !open) return
          event.preventDefault()
          closeAction(viewId)
        },
        cancel: () => closeAction(viewId),
        rename:
          open && rename
            ? {
                ...rename,
                submitLabel: text.viewsPanelRenameAction,
                onSubmit: submit(rename.disabled, () => {
                  grid.renameView(open.viewId, open.name.trim())
                  closeAction(viewId)
                }),
              }
            : undefined,
        confirmDelete:
          open?.kind === "delete"
            ? {
                question: text.viewsPanelConfirmDelete({ view: open.name }),
                label: text.viewsPanelDeleteAction,
                onClick: () => {
                  grid.deleteView(open.viewId)
                  closeAction(null)
                },
              }
            : undefined,
      }
    }),
  }
}

export type ViewsPanel = ReturnType<typeof useViewsPanel>
export type ViewsPanelItem = ViewsPanel["items"][number]

/** One view in the list. */
export function useViewsPanelItem({ key, move }: ViewsPanelItem) {
  const disabled = !move || move.disabled
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: key, disabled })
  return {
    isDragging,
    itemProps: {
      ref: setNodeRef,
      "data-dragging": isDragging || undefined,
      style: { transform: CSS.Translate.toString(transform), transition },
    },
    handleProps: move
      ? ({
          ref: setActivatorNodeRef,
          type: "button",
          "aria-label": move.label,
          ...attributes,
          ...listeners,
          disabled,
        } as const)
      : undefined,
  }
}
