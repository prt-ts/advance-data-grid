"use client"

import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react"

import type { AnyDataGrid } from "@/shared/data-grid-context"

type RowAction = { viewId: string; kind: "rename" | "delete"; name: string }

/** The views panel: a form to save the current layout, and the views to switch to, rename and delete. */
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

  const viewButtonId = (viewId: string | null) =>
    `${id}-${viewId ?? "original"}`
  // the row's form closes, so its view (or the original) takes the focus
  const [focusNext, setFocusNext] = useState<{ id: string } | null>(null)
  useEffect(() => {
    if (focusNext) document.getElementById(focusNext.id)?.focus()
  }, [focusNext])
  const closeAction = (viewId: string | null) => {
    setFocusNext({ id: viewButtonId(viewId) })
    setAction(null)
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
        key: viewId ?? "original",
        name,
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
