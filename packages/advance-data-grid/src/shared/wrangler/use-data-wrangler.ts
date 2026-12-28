import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"

import { diffWranglerTables, type WranglerDiff } from "@/shared/wrangler/diff"
import {
  areParamsComplete,
  builtInWranglerOperations,
  completeParams,
  type WranglerOperation,
  type WranglerParams,
} from "@/shared/wrangler/operations"
import {
  hasFailedStep,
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
  /** True for a sheet the user made here. */
  added: boolean
  /** Whether the user may remove it: an added sheet, or any with `removableSheets`; never the last one. */
  removable: boolean
  /** Its rows after every step. */
  readonly rowCount: number
  /** Whether its steps differ from the ones it started with, or had at the last `markSaved`. */
  readonly changed: boolean
  /** Whether one of its steps can't run: that step and the ones after it are missing from its data. */
  readonly failed: boolean
}

/** A sheet's name and its data after every step. */
export interface WranglerSheetTable {
  /** Set by `getSheetTables`. */
  id?: string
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
  /** The name of the sheet to start on; the first one when no sheet has it. */
  defaultSheet?: string
  /** Lets the user remove the original sheets too, not only the ones they added. Default false. */
  removableSheets?: boolean
  /** Runs after a sheet is added or removed, with every sheet and its steps by then. You may pass them back as `sheets`. */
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
  /** The data the grid shows, without what a preview or step removed. */
  viewedTable: WranglerTable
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
  /** Removes every step; undo brings them back. */
  clearSteps: () => void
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
  /** Removes any sheet but the last one, whatever `removableSheets` says. */
  removeSheet: (id: string) => void
  /** Call it after saving a sheet, the shown one when omitted: the steps this `wrangler` was given with no longer count as `changed`, later ones do. */
  markSaved: (sheetId?: string) => void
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
  /** The steps that count as unchanged. */
  savedSteps: Steps
  past: readonly Steps[]
  future: readonly Steps[]
  draft?: DraftState
  viewedStepId: string | null
  selectedColumn: string | null
}

const startSession = (steps: Steps = noSteps): Session => ({
  steps,
  savedSteps: steps,
  past: [],
  future: [],
  viewedStepId: null,
  selectedColumn: null,
})

function readSession(
  sessions: ReadonlyMap<string, Session>,
  id: string,
  startSteps: Steps | undefined,
  controlledSteps: Steps | undefined
): Session {
  const session = sessions.get(id) ?? startSession(startSteps)
  return controlledSteps ? { ...session, steps: controlledSteps } : session
}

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

// JSON turns infinities into null
const stepsText = (steps: Steps) =>
  JSON.stringify(steps, (_, value: unknown) =>
    value === Infinity || value === -Infinity ? { number: `${value}` } : value
  )

const sameSteps = (a: Steps, b: Steps) =>
  a === b || (a.length === b.length && stepsText(a) === stepsText(b))

/** Runs steps only when asked: a sheet that isn't shown has its own to run. */
const sheetInfo = (
  sheet: Omit<WranglerSheetInfo, "rowCount" | "changed" | "failed">,
  countRows: () => number,
  isChanged: () => boolean,
  hasFailed: () => boolean
): WranglerSheetInfo => ({
  ...sheet,
  get rowCount() {
    return countRows()
  },
  get changed() {
    return isChanged()
  },
  get failed() {
    return hasFailed()
  },
})

function nextStepId(steps: Steps) {
  const numbers = steps.map((step) =>
    Number(/^step-(\d+)$/.exec(step.id)?.[1] ?? 0)
  )
  return `step-${Math.max(0, ...numbers) + 1}`
}

/** The state behind `<DataWrangler>`, for building your own UI. */
export function useDataWrangler(
  options: DataWranglerOptions
): DataWranglerInstance {
  return useWranglerState(options, true)
}

/** Without `showDraft`, an operation being set up waits, unseen, until it is set again. */
export function useWranglerState(
  {
    data = noRows,
    columns,
    sheets: givenSheets,
    defaultSheet,
    removableSheets = false,
    onSheetsChange,
    steps: controlledSteps,
    defaultSteps = noSteps,
    onStepsChange,
    operations = builtInWranglerOperations,
  }: DataWranglerOptions,
  showDraft: boolean
): DataWranglerInstance {
  const [readTable] = useState(createTableReader)
  const [firstSteps] = useState(controlledSteps ?? defaultSteps)
  const [addedSheets, setAddedSheets] = useState<readonly KnownSheet[]>([])
  const [sessions, setSessions] = useState<ReadonlyMap<string, Session>>(
    new Map()
  )
  const [removedIds, setRemovedIds] = useState<ReadonlySet<string>>(new Set())
  const [wantedSheetId, setWantedSheetId] = useState(() => {
    const start = givenSheets?.find((sheet) => sheet.name === defaultSheet)
    return start && (start.id ?? start.name)
  })

  const given = useMemo<readonly KnownSheet[]>(
    () =>
      givenSheets
        ? givenSheets.map((sheet) => ({ ...sheet, id: sheet.id ?? sheet.name }))
        : [{ id: mainSheetId, name: "", data, columns }],
    [givenSheets, data, columns]
  )
  // once the app drops a removed sheet from `sheets`, it may bring it back
  if ([...removedIds].some((id) => !given.some((item) => item.id === id))) {
    setRemovedIds(
      new Set(given.map(({ id }) => id).filter((id) => removedIds.has(id)))
    )
  }
  const withAdded = (
    own: readonly KnownSheet[],
    added: readonly KnownSheet[],
    removed: ReadonlySet<string>
  ) => {
    const all = [
      ...own,
      // the app may have taken them into `sheets`
      ...added.filter(({ id }) => !own.some((item) => item.id === id)),
    ]
    const left = all.filter(({ id }) => !removed.has(id))
    // never hide every sheet
    return left.length ? left : all
  }
  const allSheets = withAdded(given, addedSheets, removedIds)
  const sheet =
    allSheets.find((item) => item.id === wantedSheetId) ??
    allSheets[0] ??
    ({ id: mainSheetId, name: "", data: noRows } satisfies KnownSheet)
  const isControlled = (id: string) =>
    controlledSteps !== undefined && !givenSheets && id === mainSheetId
  const startOf = ({ id, steps: sheetSteps }: KnownSheet) =>
    !givenSheets && id === mainSheetId ? firstSteps : sheetSteps
  const sessionOf = (item: KnownSheet, from = sessions) =>
    readSession(
      from,
      item.id,
      startOf(item),
      isControlled(item.id) ? controlledSteps : undefined
    )
  const resultsOf = (item: KnownSheet, itemSteps: Steps) =>
    runWranglerSteps(readTable(item), itemSteps, operations)
  const tableAfter = (item: KnownSheet, itemSteps: Steps) =>
    resultsOf(item, itemSteps).at(-1)?.after ?? readTable(item)
  const sheetInfos = allSheets.map((item): WranglerSheetInfo => {
    const added = addedSheets.some(({ id }) => id === item.id)
    return sheetInfo(
      {
        id: item.id,
        name: item.name,
        added,
        removable: allSheets.length > 1 && (removableSheets || added),
      },
      () => {
        const { steps: itemSteps } = sessionOf(item)
        return itemSteps.length
          ? tableAfter(item, itemSteps).rowIds.length
          : item.data.length
      },
      () => {
        const { steps: itemSteps, savedSteps } = sessionOf(item)
        return !sameSteps(itemSteps, savedSteps)
      },
      () => {
        const { steps: itemSteps } = sessionOf(item)
        return itemSteps.length > 0 && hasFailedStep(resultsOf(item, itemSteps))
      }
    )
  })
  const session = sessionOf(sheet)
  const { steps, past, future } = session
  const draftState = showDraft ? session.draft : undefined
  const { viewedStepId, selectedColumn } = session
  // several calls in one event handler build on each other, and an instance
  // may be used after a wait, when the app has passed other sheets
  const latest = useRef({ given, sessions, addedSheets, removedIds })
  useEffect(() => {
    latest.current = {
      given,
      sessions: new Map(sessions).set(sheet.id, session),
      addedSheets,
      removedIds,
    }
  })
  const now = () => latest.current.sessions.get(sheet.id) ?? session
  const update = (change: Partial<Session>) => {
    latest.current.sessions = new Map(latest.current.sessions).set(sheet.id, {
      ...now(),
      ...change,
    })
    setSessions(latest.current.sessions)
  }
  // controlled steps change only when the app passes new ones
  const latestSteps = (item: KnownSheet) =>
    sessionOf(item, latest.current.sessions).steps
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
  const request = useMemo(
    () => operation && params && { operation, params, table: draftTable },
    [operation, params, draftTable]
  )
  // typing stays quick while a large preview catches up
  const deferred = useDeferredValue(request)
  const preview = useMemo(
    () =>
      deferred &&
      // not the form or the sheet from a moment ago
      deferred.operation === operation &&
      deferred.table === draftTable &&
      areParamsComplete(deferred.operation, deferred.params, deferred.table)
        ? tryOperation(deferred.operation, deferred.table, deferred.params)
        : undefined,
    [deferred, operation, draftTable]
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
            deferred === request,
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
    const { steps: old, past: oldPast } = now()
    update({
      steps: next,
      past: [...oldPast, old],
      future: [],
      draft: undefined,
      viewedStepId: null,
      ...change,
    })
    onStepsChange?.(next, sheet.id)
  }
  const latestSheets = () => {
    const {
      given: own,
      addedSheets: added,
      removedIds: removed,
    } = latest.current
    return withAdded(own, added, removed)
  }
  const changeSheets = (
    added: readonly KnownSheet[],
    removed: ReadonlySet<string>
  ) => {
    latest.current.addedSheets = added
    latest.current.removedIds = removed
    setAddedSheets(added)
    setRemovedIds(removed)
    const all = latestSheets()
    onSheetsChange?.(
      all.map((item) => ({
        ...item,
        steps: latestSteps(item),
      }))
    )
  }

  return {
    table,
    view,
    viewedTable: viewAfter,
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
      const old = now().steps
      const done = runWranglerSteps(original, old, operations)
      if (hasFailedStep(done)) return false
      const before = done.at(-1)?.after ?? original
      const complete = completeParams(chosen, params, before)
      if (
        !areParamsComplete(chosen, complete, before) ||
        tryOperation(chosen, before, complete).error !== undefined
      ) {
        return false
      }
      changeSteps([
        ...old,
        { id: nextStepId(old), operation: operationId, params: complete },
      ])
      return true
    },
    editStep: (stepId) => {
      const step = steps.find((item) => item.id === stepId)
      if (!step) return
      const { operation: operationId, params } = step
      update({ draft: { operationId, params, stepId } })
    },
    setDraftParams: (next) => {
      const { draft: open } = now()
      if (open) update({ draft: { ...open, params: next } })
    },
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
      changeSteps(now().steps.filter((step) => step.id !== stepId)),
    clearSteps: () => {
      if (now().steps.length) changeSteps(noSteps)
    },
    viewStep: (stepId) => update({ viewedStepId: stepId }),
    viewedStepId,
    undo: () => {
      const { past: done, future: undone, steps: old } = now()
      const previous = done.at(-1)
      if (!previous) return
      changeSteps(previous, {
        past: done.slice(0, -1),
        future: [old, ...undone],
      })
    },
    redo: () => {
      const [next, ...rest] = now().future
      if (next) changeSteps(next, { future: rest })
    },
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    selectedColumn,
    selectColumn,
    sheets: sheetInfos,
    activeSheetId: sheet.id,
    selectSheet: setWantedSheetId,
    addSheet: (added) => {
      const { addedSheets: old, removedIds: removed } = latest.current
      // a removed sheet keeps its name while `sheets` still holds it
      const taken = new Set(
        [...latest.current.given, ...old].flatMap(({ id, name }) => [id, name])
      )
      const name = uniqueName(added.name, taken)
      // a sheet added and removed before may have had the name
      const others = new Set(removed)
      others.delete(name)
      changeSheets([...old, { ...added, id: name, name }], others)
      setWantedSheetId(name)
    },
    removeSheet: (id) => {
      const all = latestSheets()
      const index = all.findIndex((item) => item.id === id)
      if (index < 0 || all.length < 2) return
      const others = new Map(latest.current.sessions)
      others.delete(id)
      latest.current.sessions = others
      setSessions(others)
      changeSheets(
        latest.current.addedSheets.filter((item) => item.id !== id),
        latest.current.given.some((item) => item.id === id)
          ? new Set(latest.current.removedIds).add(id)
          : latest.current.removedIds
      )
      // by now the user may be on another sheet than at the last render
      setWantedSheetId((wanted) =>
        (wanted ?? all[0]?.id) === id ? all[index - 1]?.id : wanted
      )
    },
    markSaved: (sheetId = sheet.id) => {
      const item = latestSheets().find(({ id }) => id === sheetId)
      if (!item) return
      const saved = latest.current.sessions.get(sheetId) ?? sessionOf(item)
      latest.current.sessions = new Map(latest.current.sessions).set(sheetId, {
        ...saved,
        // not the latest: a step made while the app was saving isn't saved
        savedSteps: sessionOf(item).steps,
      })
      setSessions(latest.current.sessions)
    },
    getSheetTables: () =>
      latestSheets().map((item) => ({
        id: item.id,
        name: item.name,
        table: tableAfter(item, latestSteps(item)),
      })),
  }
}
