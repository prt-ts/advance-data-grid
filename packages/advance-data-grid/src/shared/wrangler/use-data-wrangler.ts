import { useDeferredValue, useMemo, useState } from "react"

import { diffWranglerTables, type WranglerDiff } from "@/shared/wrangler/diff"
import {
  areParamsComplete,
  builtInWranglerOperations,
  completeParams,
  type WranglerOperation,
  type WranglerParams,
} from "@/shared/wrangler/operations"
import {
  runWranglerSteps,
  tryOperation,
  wranglerPandasCode,
  type WranglerStep,
  type WranglerStepResult,
} from "@/shared/wrangler/steps"
import {
  createWranglerTable,
  type WranglerColumnInput,
  type WranglerTable,
} from "@/shared/wrangler/table"

export interface DataWranglerOptions {
  /** The rows to clean; they are never changed. */
  data: readonly object[]
  /** Which columns to read and their types; found in the rows when omitted. Keep the array stable. */
  columns?: readonly WranglerColumnInput[]
  /** The applied steps, when you hold them yourself. */
  steps?: readonly WranglerStep[]
  defaultSteps?: readonly WranglerStep[]
  onStepsChange?: (steps: readonly WranglerStep[]) => void
  /** Replaces the operations on offer, e.g. `[...builtInWranglerOperations, mine]`. Keep the array stable. */
  operations?: readonly WranglerOperation[]
}

/** An operation being set up: a new step, or a change to the step `stepId`. */
export interface WranglerDraft {
  operation: WranglerOperation
  params: WranglerParams
  stepId?: string
  /** The data the operation starts from. */
  table: WranglerTable
  /** True once the form has everything it needs. */
  complete: boolean
  /** True when the grid shows what these parameters do. */
  ready: boolean
  error?: string
}

export interface DataWranglerInstance {
  /** The data after every step. */
  table: WranglerTable
  /** What the grid shows: the latest data, a preview, or an earlier step. */
  view: WranglerDiff
  viewing: "latest" | "preview" | "step" | "original"
  steps: readonly WranglerStep[]
  results: readonly WranglerStepResult[]
  operations: readonly WranglerOperation[]
  /** pandas code for the applied steps. */
  code: string
  draft: WranglerDraft | undefined
  startOperation: (operationId: string, params?: WranglerParams) => void
  editStep: (stepId: string) => void
  setDraftParams: (params: WranglerParams) => void
  applyDraft: () => void
  discardDraft: () => void
  removeStep: (stepId: string) => void
  /** A step to look at, `"original"`, or `null` for the latest data. */
  viewStep: (stepId: string | null) => void
  viewedStepId: string | null
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  selectedColumn: string | null
  selectColumn: (name: string | null) => void
}

interface DraftState {
  operationId: string
  params: WranglerParams
  stepId?: string
}

type Steps = readonly WranglerStep[]

const noSteps: Steps = []

const unchangedView = (table: WranglerTable): WranglerDiff => ({
  columns: table.columns.map((column) => ({
    name: column.name,
    type: column.type,
    before: column,
    after: column,
  })),
  rows: table.rowIds.map((id, index) => ({ id, before: index, after: index })),
  addedRows: 0,
  removedRows: 0,
  replaced: false,
})

function nextStepId(steps: Steps) {
  const numbers = steps.map((step) =>
    Number(/^step-(\d+)$/.exec(step.id)?.[1] ?? 0)
  )
  return `step-${Math.max(0, ...numbers) + 1}`
}

/** The state behind `<DataWrangler>`, for building your own UI. */
export function useDataWrangler({
  data,
  columns,
  steps: controlledSteps,
  defaultSteps = noSteps,
  onStepsChange,
  operations = builtInWranglerOperations,
}: DataWranglerOptions): DataWranglerInstance {
  const [ownSteps, setOwnSteps] = useState<Steps>(defaultSteps)
  const steps = controlledSteps ?? ownSteps
  const [past, setPast] = useState<Steps[]>([])
  const [future, setFuture] = useState<Steps[]>([])
  const [draftState, setDraftState] = useState<DraftState>()
  const [viewedStepId, setViewedStepId] = useState<string | null>(null)
  const [selectedColumn, selectColumn] = useState<string | null>(null)

  const original = useMemo(
    () => createWranglerTable(data, columns),
    [data, columns]
  )
  const results = useMemo(
    () => runWranglerSteps(original, steps, operations),
    [original, steps, operations]
  )
  const table = results.at(-1)?.after ?? original
  const code = useMemo(() => wranglerPandasCode(results), [results])

  const editedResult = results.find(
    (result) => result.step.id === draftState?.stepId
  )
  const draftTable = editedResult?.before ?? table
  const operation = operations.find(
    (item) => item.id === draftState?.operationId
  )
  const params = useMemo(
    () =>
      operation &&
      draftState &&
      completeParams(operation, draftState.params, draftTable),
    [operation, draftState, draftTable]
  )
  // typing stays quick while a large preview catches up
  const previewParams = useDeferredValue(params)
  const preview = useMemo(
    () =>
      operation &&
      previewParams &&
      areParamsComplete(operation, previewParams, draftTable)
        ? tryOperation(operation, draftTable, previewParams)
        : undefined,
    [operation, previewParams, draftTable]
  )
  const draft: WranglerDraft | undefined =
    operation && params
      ? {
          operation,
          params,
          stepId: draftState?.stepId,
          table: draftTable,
          complete: areParamsComplete(operation, params, draftTable),
          ready:
            preview !== undefined &&
            preview.error === undefined &&
            previewParams === params,
          error: preview?.error,
        }
      : undefined

  const viewedResult = results.find((result) => result.step.id === viewedStepId)
  const viewing = draft
    ? "preview"
    : viewedStepId === "original"
      ? "original"
      : viewedResult
        ? "step"
        : "latest"
  const [viewBefore, viewAfter] =
    viewing === "preview"
      ? [draftTable, preview?.table ?? draftTable]
      : viewing === "original"
        ? [original, original]
        : viewing === "step"
          ? [viewedResult!.before, viewedResult!.after]
          : [table, table]
  const view = useMemo(
    () =>
      viewBefore === viewAfter
        ? unchangedView(viewAfter)
        : diffWranglerTables(viewBefore, viewAfter),
    [viewBefore, viewAfter]
  )

  const setSteps = (next: Steps) => {
    if (controlledSteps === undefined) setOwnSteps(next)
    onStepsChange?.(next)
    setViewedStepId(null)
  }
  const changeSteps = (next: Steps) => {
    setPast([...past, steps])
    setFuture([])
    setSteps(next)
  }

  return {
    table,
    view,
    viewing,
    steps,
    results,
    operations,
    code,
    draft,
    startOperation: (operationId, startParams = {}) =>
      setDraftState({ operationId, params: startParams }),
    editStep: (stepId) => {
      const step = steps.find((item) => item.id === stepId)
      if (!step) return
      setDraftState({
        operationId: step.operation,
        params: step.params,
        stepId,
      })
    },
    setDraftParams: (next) =>
      setDraftState((old) => old && { ...old, params: next }),
    applyDraft: () => {
      if (!draft?.complete) return
      const { stepId } = draft
      // the preview may be a moment behind, so check what is applied
      if (tryOperation(draft.operation, draft.table, draft.params).error) return
      const step: WranglerStep = {
        id: stepId ?? nextStepId(steps),
        operation: draft.operation.id,
        params: draft.params,
      }
      changeSteps(
        stepId
          ? steps.map((item) => (item.id === stepId ? step : item))
          : [...steps, step]
      )
      setDraftState(undefined)
    },
    discardDraft: () => setDraftState(undefined),
    removeStep: (stepId) => {
      changeSteps(steps.filter((step) => step.id !== stepId))
      setDraftState(undefined)
    },
    viewStep: setViewedStepId,
    viewedStepId,
    undo: () => {
      const previous = past.at(-1)
      if (!previous) return
      setPast(past.slice(0, -1))
      setFuture([steps, ...future])
      setDraftState(undefined)
      setSteps(previous)
    },
    redo: () => {
      const [next, ...rest] = future
      if (!next) return
      setPast([...past, steps])
      setFuture(rest)
      setDraftState(undefined)
      setSteps(next)
    },
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    selectedColumn,
    selectColumn,
  }
}
