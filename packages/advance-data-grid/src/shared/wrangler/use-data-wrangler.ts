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

/** One of several tables in the same workspace, each with its own steps and undo history. */
export interface WranglerSheet {
  /** The name when omitted; every sheet needs its own. */
  id?: string
  name: string
  /** The rows to clean; they are never changed. */
  data: readonly object[]
  /** Which columns to read and their types; found in the rows when omitted. Keep the array stable. */
  columns?: readonly WranglerColumnInput[]
  /** The steps it starts with. */
  steps?: readonly WranglerStep[]
}

export interface WranglerSheetInfo {
  id: string
  name: string
  /** True for a sheet the user made here, which can be removed again. */
  added: boolean
}

/** A sheet's name and its data after every step. */
export interface WranglerSheetTable {
  name: string
  table: WranglerTable
}

export interface DataWranglerOptions {
  /** The rows to clean; they are never changed. Leave out when you pass `sheets`. */
  data?: readonly object[]
  /** Which columns to read and their types; found in the rows when omitted. Keep the array stable. */
  columns?: readonly WranglerColumnInput[]
  /** Several tables instead of `data`, each with its own steps. Keep the array stable, and change the `key` to open another file. */
  sheets?: readonly WranglerSheet[]
  /** Runs after the user adds or removes a sheet, with every sheet. */
  onSheetsChange?: (sheets: readonly WranglerSheet[]) => void
  /** The steps applied to `data`, when you hold them yourself. */
  steps?: readonly WranglerStep[]
  defaultSteps?: readonly WranglerStep[]
  /** Also says which sheet's steps changed. */
  onStepsChange?: (steps: readonly WranglerStep[], sheetId: string) => void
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
  /** Adds a step at once, without a preview; false when it can't run. */
  applyOperation: (operationId: string, params: WranglerParams) => boolean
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
  sheets: readonly WranglerSheetInfo[]
  activeSheetId: string
  selectSheet: (id: string) => void
  /** Adds a sheet and shows it; a taken name gets a number. */
  addSheet: (sheet: Omit<WranglerSheet, "id">) => void
  /** Removes a sheet the user added. */
  removeSheet: (id: string) => void
  /** Every sheet after its steps. */
  getSheetTables: () => WranglerSheetTable[]
}

interface DraftState {
  operationId: string
  params: WranglerParams
  stepId?: string
}

type Steps = readonly WranglerStep[]

const noSteps: Steps = []

/** What the user did with one sheet; kept while another is shown. */
interface Session {
  steps: Steps
  past: readonly Steps[]
  future: readonly Steps[]
  draft?: DraftState
  viewedStepId: string | null
  selectedColumn: string | null
}

const startSession = (steps: Steps = noSteps): Session => ({
  steps,
  past: [],
  future: [],
  viewedStepId: null,
  selectedColumn: null,
})

interface KnownSheet extends WranglerSheet {
  id: string
}

const mainSheetId = "data"
const noRows: readonly object[] = []

function uniqueName(name: string, taken: ReadonlySet<string>) {
  let unique = name
  for (let copy = 2; taken.has(unique); copy++) unique = `${name} ${copy}`
  return unique
}

/** Reads a sheet's rows once, so going back to it keeps its cached steps. */
function createTableReader() {
  const read = new WeakMap<
    readonly object[],
    { columns: WranglerSheet["columns"]; table: WranglerTable }
  >()
  return ({ data, columns }: WranglerSheet) => {
    const known = read.get(data)
    if (known && known.columns === columns) return known.table
    const table = createWranglerTable(data, columns)
    read.set(data, { columns, table })
    return table
  }
}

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
  data = noRows,
  columns,
  sheets: givenSheets,
  onSheetsChange,
  steps: controlledSteps,
  defaultSteps = noSteps,
  onStepsChange,
  operations = builtInWranglerOperations,
}: DataWranglerOptions): DataWranglerInstance {
  const [readTable] = useState(createTableReader)
  const [addedSheets, setAddedSheets] = useState<readonly KnownSheet[]>([])
  const [sessions, setSessions] = useState<Readonly<Record<string, Session>>>(
    {}
  )
  const [wantedSheetId, setWantedSheetId] = useState<string>()

  const given = useMemo<readonly KnownSheet[]>(
    () =>
      givenSheets
        ? givenSheets.map((sheet) => ({ ...sheet, id: sheet.id ?? sheet.name }))
        : [{ id: mainSheetId, name: "", data, columns }],
    [givenSheets, data, columns]
  )
  const allSheets = [...given, ...addedSheets]
  const sheet =
    allSheets.find((item) => item.id === wantedSheetId) ??
    allSheets[0] ??
    ({ id: mainSheetId, name: "", data: noRows } satisfies KnownSheet)
  const isControlled = (id: string) =>
    controlledSteps !== undefined && !givenSheets && id === mainSheetId
  const sessionOf = ({ id, steps: firstSteps }: KnownSheet): Session => {
    const session =
      sessions[id] ??
      startSession(
        !givenSheets && id === mainSheetId ? defaultSteps : firstSteps
      )
    return isControlled(id) ? { ...session, steps: controlledSteps! } : session
  }
  const session = sessionOf(sheet)
  const { steps, past, future, draft: draftState } = session
  const { viewedStepId, selectedColumn } = session
  const update = (change: Partial<Session>) =>
    setSessions((old) => ({
      ...old,
      [sheet.id]: { ...(old[sheet.id] ?? session), ...change },
    }))
  const selectColumn = (name: string | null) => update({ selectedColumn: name })

  const original = readTable(sheet)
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

  const changeSteps = (next: Steps, change?: Partial<Session>) => {
    update({
      steps: next,
      past: [...past, steps],
      future: [],
      draft: undefined,
      viewedStepId: null,
      ...change,
    })
    onStepsChange?.(next, sheet.id)
  }
  const changeAddedSheets = (next: readonly KnownSheet[]) => {
    setAddedSheets(next)
    onSheetsChange?.([...given, ...next])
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
      update({ draft: { operationId, params: startParams } }),
    applyOperation: (operationId, params) => {
      const chosen = operations.find((item) => item.id === operationId)
      if (!chosen) return false
      const complete = completeParams(chosen, params, table)
      if (
        !areParamsComplete(chosen, complete, table) ||
        tryOperation(chosen, table, complete).error !== undefined
      ) {
        return false
      }
      changeSteps([
        ...steps,
        { id: nextStepId(steps), operation: operationId, params: complete },
      ])
      return true
    },
    editStep: (stepId) => {
      const step = steps.find((item) => item.id === stepId)
      if (!step) return
      const { operation: operationId, params } = step
      update({ draft: { operationId, params, stepId } })
    },
    setDraftParams: (next) =>
      draftState && update({ draft: { ...draftState, params: next } }),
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
    },
    discardDraft: () => update({ draft: undefined }),
    removeStep: (stepId) =>
      changeSteps(steps.filter((step) => step.id !== stepId)),
    viewStep: (stepId) => update({ viewedStepId: stepId }),
    viewedStepId,
    undo: () => {
      const previous = past.at(-1)
      if (!previous) return
      changeSteps(previous, {
        past: past.slice(0, -1),
        future: [steps, ...future],
      })
    },
    redo: () => {
      const [next, ...rest] = future
      if (next) changeSteps(next, { future: rest })
    },
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    selectedColumn,
    selectColumn,
    sheets: allSheets.map(({ id, name }, index) => ({
      id,
      name,
      added: index >= given.length,
    })),
    activeSheetId: sheet.id,
    selectSheet: setWantedSheetId,
    addSheet: (added) => {
      const taken = new Set(allSheets.flatMap(({ id, name }) => [id, name]))
      const name = uniqueName(added.name, taken)
      changeAddedSheets([...addedSheets, { ...added, id: name, name }])
      setWantedSheetId(name)
    },
    removeSheet: (id) => {
      if (!addedSheets.some((item) => item.id === id)) return
      changeAddedSheets(addedSheets.filter((item) => item.id !== id))
      setSessions(({ [id]: _, ...rest }) => rest)
      if (id !== sheet.id) return
      const at = allSheets.findIndex((item) => item.id === id)
      setWantedSheetId(allSheets[at - 1]?.id)
    },
    getSheetTables: () =>
      allSheets.map((item) => {
        const before = readTable(item)
        return {
          name: item.name,
          table:
            runWranglerSteps(before, sessionOf(item).steps, operations).at(-1)
              ?.after ?? before,
        }
      }),
  }
}
