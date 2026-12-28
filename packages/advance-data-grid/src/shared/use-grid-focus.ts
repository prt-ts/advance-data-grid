import type { RowData } from "@tanstack/react-table"
import { useLayoutEffect, useRef, type RefObject } from "react"

import { getGridRowModel } from "@/headless/grid-row-model"
import type { FocusMove } from "@/headless/keyboard-navigation-feature"
import { isRowNavigation } from "@/headless/row-navigation-feature"
import type { DataGridVirtualizer } from "@/headless/use-data-grid-virtualizer"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import type { GridFocus } from "@/shared/data-grid-focus"
import { focusGuardSlot, getTabbables, isAfter } from "@/shared/tabbable"
import type { GridFocusPosition } from "@/shared/data-grid-keys"

/** Where a header sits: over leaf column `index`, in header row `level` (its aria-rowindex). */
export interface HeaderPlace {
  index: number
  span: number
  level: number
}

// Detail Rows (and any nested Grid in them) keep their own keys and focus.
export const inDetailRow = (root: Element | null, target: Element) => {
  const detail = target.closest('[data-slot="data-grid-detail-row"]')
  return !!detail && !!root?.contains(detail)
}

/** Moves focus over the Grid's cells and headers: each move scrolls its target into view and keeps DOM focus on it. */
export function useGridFocus(
  grid: AnyDataGrid,
  layout: DataGridVirtualizer<RowData>,
  scrollRef: RefObject<HTMLDivElement | null>,
  focus: GridFocus
) {
  const position = grid.getFocusPosition() as GridFocusPosition | undefined
  const tabStop = position?.cell.id
  const rowId = position?.cell.row.id

  useLayoutEffect(() => {
    focus.attach(scrollRef.current)
    focus.setTabStopCellId(tabStop)
    if (!focus.isInRow(rowId)) focus.setEnteredRow(undefined)
  }, [focus, scrollRef, tabStop, rowId])

  const isPinnedRow = (rowId: string) =>
    layout.topRows.some((row) => row.id === rowId) ||
    layout.bottomRows.some((row) => row.id === rowId)

  // index in `layout.rows`; -1 for pinned rows
  const centerIndexOf = (target: GridFocusPosition) => {
    const rowId = target.cell.row.id
    const index = target.rowIndex - layout.topRows.length
    if (layout.rows[index]?.id === rowId) return index
    if (isPinnedRow(rowId)) return -1
    return layout.rows.findIndex((row) => row?.id === rowId)
  }

  const columnIndexOf = (columnId: string) =>
    layout.columns.findIndex((column) => column.id === columnId)

  // A row with an open Detail Row is laid out as one tall item; the row alone being in view is enough.
  const isAboveDetailInView = (index: number) => {
    const element = scrollRef.current
    const item = layout.rowVirtualizer.measurementsCache[index]
    const height = layout.getRowHeight(index)
    if (!element || !item || !layout.rows[index]?.getIsDetailRowOpen()) {
      return false
    }
    const { bottom } = layout.insets
    return (
      item.start >= element.scrollTop + layout.getCoveredTop(index) &&
      item.start + height <= element.scrollTop + element.clientHeight - bottom
    )
  }

  // read anew: an edit that just ended leaves the row where it really is
  const isEditingRow = (rowId: string) =>
    rowId === layout.stickyRowId &&
    (grid.getEditingRowId() ?? grid.atoms.editingCell.get()?.rowId) === rowId

  const scrollTo = (target: GridFocusPosition) => {
    // Pinned rows and the sticky editing row are always on screen.
    const rowIndex = centerIndexOf(target)
    if (
      rowIndex >= 0 &&
      !isEditingRow(target.cell.row.id) &&
      !isAboveDetailInView(rowIndex)
    ) {
      layout.scrollToRow(rowIndex)
    }
    const columnIndex = columnIndexOf(target.cell.column.id)
    if (columnIndex >= 0) layout.scrollToColumn(columnIndex)
  }

  // reads the Focused Cell anew: the caller may just have moved it
  const reveal = () => {
    const cell = grid.getFocusedCell()
    if (cell) grid.showRowPage(cell.row.id)
    const focused = grid.getFocusPosition() as GridFocusPosition | undefined
    if (focused) scrollTo(focused)
  }

  // A new page starts at its top, unless it was opened to show a cell.
  const pageIndex = getGridRowModel(grid).getPage()?.pageIndex
  const shownPage = useRef(pageIndex)
  const cornerToShow = useRef<GridFocusPosition | undefined>(undefined)
  useLayoutEffect(() => {
    if (shownPage.current === pageIndex) return
    shownPage.current = pageIndex
    const corner = cornerToShow.current
    cornerToShow.current = undefined
    const focusedRowId = grid.getFocusedCell()?.row.id
    if (corner) scrollTo(corner)
    else if (
      position &&
      position.cell.row.id === focusedRowId &&
      focusedRowId !== layout.stickyRowId
    ) {
      scrollTo(position)
    } else scrollRef.current?.scrollTo({ top: 0 })
  })

  const getCellElement = () => {
    const root = scrollRef.current
    const stops = root?.querySelectorAll<HTMLElement>(
      '[role="gridcell"][data-tab-stop]'
    )
    // a nested Grid has its own
    return [...(stops ?? [])].find((stop) => !inDetailRow(root, stop))
  }

  const pageSize = () => {
    const element = scrollRef.current
    const size = layout.rowVirtualizer.options.estimateSize(0)
    if (!element || size <= 0) return undefined
    const fixed = layout.insets.top + layout.insets.bottom
    return Math.max(1, Math.floor((element.clientHeight - fixed) / size))
  }

  const moveCell = (move: FocusMove) => {
    const next = grid.moveFocus(move, { pageSize: pageSize() }) as
      GridFocusPosition | undefined
    if (!next) return false
    focus.setActive(true)
    scrollTo(next)
    return true
  }

  useLayoutEffect(() => {
    focus.setNavigator(moveCell)
    focus.setRevealer(reveal)
  })

  // a corner on another page shows once that page is drawn
  const showCorner = (target: GridFocusPosition) => {
    const rowId = target.cell.row.id
    if (centerIndexOf(target) < 0 && !isPinnedRow(rowId)) {
      cornerToShow.current = target
      grid.showRowPage(rowId)
    } else scrollTo(target)
  }

  // rows not loaded yet are holes: stop at the first one and scroll there, which loads it
  const waitForRow = (from: GridFocusPosition, move: FocusMove) => {
    const page = pageSize() ?? 10
    const steps: Partial<Record<FocusMove, number>> = {
      down: 1,
      up: -1,
      pageDown: page,
      pageUp: -page,
    }
    const step = steps[move]
    const start = centerIndexOf(from)
    if (!step || start < 0) return false
    const end = Math.min(layout.rows.length - 1, Math.max(0, start + step))
    for (let i = start; i !== end;) {
      i += Math.sign(step)
      if (layout.rows[i] === undefined) {
        layout.scrollToRow(i)
        return true
      }
    }
    return false
  }

  // The header over leaf column `index` in header row `level`; a shallow leaf's header sits in a lower row.
  const headerAt = (level: number, index: number, orBelow: boolean) => {
    const root = scrollRef.current
    if (!root) return null
    for (let row = level; row <= layout.headerRowCount; row++) {
      const headers = root.querySelectorAll<HTMLElement>(
        `[role="row"][aria-rowindex="${row}"] [role="columnheader"]`
      )
      for (const header of headers) {
        const place = getHeaderPlace(header)
        if (index >= place.index && index < place.index + place.span) {
          return header
        }
      }
      if (!orBelow) return null
    }
    return null
  }

  const getHeaderPlace = (header: Element): HeaderPlace => ({
    index: Number(header.getAttribute("aria-colindex")) - 1,
    span: Number(header.getAttribute("aria-colspan") ?? 1),
    level:
      Number(header.closest('[role="row"]')?.getAttribute("aria-rowindex")) ||
      layout.headerRowCount,
  })

  const focusRequestedHeader = () => {
    const request = focus.takeHeader()
    if (!request) return
    const header = headerAt(request.level, request.index, true)
    if (header) header.focus({ preventScroll: true })
    else focus.requestHeader(request)
  }

  useLayoutEffect(focusRequestedHeader)

  const moveToHeader = (index: number, level = layout.headerRowCount) => {
    if (!layout.columns[index]) return
    focus.setActive(false)
    focus.requestHeader({ level, index })
    layout.scrollToColumn(index)
    focusRequestedHeader()
  }

  const enterFirstRow = (columnIndex: number) => {
    const row = layout.topRows[0] ?? layout.rows[0]
    const column = layout.columns[columnIndex]
    if (!row || !column) return
    focus.setActive(true)
    // `position` falls back to the first cell when there is no Focused Cell
    if (
      grid.getFocusedCell()?.id !== row.getAllCellsByColumnId()[column.id]?.id
    ) {
      grid.setFocusedCell(row.id, column.id)
    }
    if (!layout.topRows[0]) layout.scrollToRow(0)
    layout.scrollToColumn(columnIndex)
    getCellElement()?.focus({ preventScroll: true })
  }

  // The cell the user was on last, else the first column's header.
  const enter = () => {
    const hasHeaders = scrollRef.current?.querySelector('[role="columnheader"]')
    // before anything is drawn, the header takes focus when it is
    if (!grid.getFocusedCell() && (hasHeaders || !getCellElement())) {
      moveToHeader(0)
      return
    }
    if (!position) return
    focus.setActive(true)
    scrollTo(position)
    getCellElement()?.focus({ preventScroll: true })
  }

  const getDetails = () => {
    const root = scrollRef.current
    const details = root?.querySelectorAll<HTMLElement>("[data-detail-of]")
    // not those of a nested Grid
    return [...(details ?? [])].filter(
      (detail) => !inDetailRow(root, detail.parentElement!)
    )
  }

  const getDetailOf = (rowId: string) =>
    getDetails().find((detail) => detail.dataset.detailOf === rowId)

  // false when nothing in the Detail Row takes focus
  const enterDetail = (rowId: string) => {
    const detail = getDetailOf(rowId)
    const first = detail && getTabbables(detail)[0]
    first?.focus()
    return !!first
  }

  useLayoutEffect(() => {
    const rowId = focus.getDetailRequest()
    if (rowId === undefined || !getDetailOf(rowId)) return
    focus.requestDetail(undefined)
    enterDetail(rowId)
  })

  return {
    position,
    enterDetail,
    /** Focuses the row's Detail Row once it is drawn. */
    enterDetailWhenDrawn: (rowId: string) => {
      focus.requestDetail(rowId)
    },
    cancelEnterDetail: () => {
      focus.requestDetail(undefined)
    },
    getDetailAround: (target: Element) =>
      getDetails().find((detail) => detail.contains(target)),
    /** Goes back to the cell that opens and closes the Detail Row. */
    leaveDetail: (detail: HTMLElement) => {
      const row = grid.getRow(detail.dataset.detailOf ?? "", true)
      const focused = grid.getFocusedCell()
      const cell =
        focused?.row.id === row.id
          ? focused
          : row
              .getAllCells()
              .find(
                (item) => item.getIsTreeCell() || item.getIsDetailToggleCell()
              )
      if (cell && cell !== focused) grid.setFocusedCell(row.id, cell.column.id)
      focus.setActive(true)
      const target = grid.getFocusPosition() as GridFocusPosition | undefined
      if (target) scrollTo(target)
      const node = [
        ...(scrollRef.current?.querySelectorAll<HTMLElement>(
          '[data-slot="data-grid-cell"]'
        ) ?? []),
      ].find(
        (item) =>
          item.dataset.rowId === row.id &&
          item.dataset.columnId === cell?.column.id &&
          !inDetailRow(scrollRef.current, item)
      )
      // a cell not drawn yet takes focus when it is
      if (node) node.focus({ preventScroll: true })
      else focus.holdFocus()
    },
    /** Lets the browser's own Tab go past the Grid and its Detail Rows; true when it stopped at a control in a cell. */
    leaveByTab: (from: Element, back: boolean) => {
      const root = scrollRef.current
      const guard = root?.nextElementSibling as HTMLElement | null | undefined
      if (back) focus.holdFocus()
      if (back || !root || guard?.dataset.slot !== focusGuardSlot) return false
      const next = getTabbables(root).find(
        (stop) => isAfter(stop, from) && !inDetailRow(root, stop)
      )
      if (next) {
        next.focus()
        return true
      }
      focus.holdFocus(guard)
      return false
    },
    getCellElement,
    /** Row navigation: whether the user is among the cells of the focused row. */
    getIsInRow: () => focus.isInRow(rowId),
    /** Goes into the focused row, to the cell the user was on last or where `move` leads. */
    enterRow: (move?: FocusMove) => {
      if (!position) return false
      focus.setEnteredRow(rowId)
      if (move) moveCell(move)
      else scrollTo(position)
      return true
    },
    /** From a control to its cell, and from a cell back to the row. */
    leaveRow: (from: HTMLElement) => {
      const cell = getCellElement()
      if (cell && cell !== from) cell.focus({ preventScroll: true })
      else focus.setEnteredRow(undefined)
      return true
    },
    /** Whether a popup editor just closed on the Focused Cell. */
    getPopupClosed: () => focus.isPopupClosed(tabStop),
    reveal,
    /** Moves the Focused Cell, into the headers above the first row. */
    move: (move: FocusMove) => {
      if (move === "up" && position?.rowIndex === 0) {
        moveToHeader(columnIndexOf(position.cell.column.id))
        return true
      }
      if (position && waitForRow(position, move)) return true
      moveCell(move)
      return true
    },
    extendRange: (move: FocusMove) => {
      const corner = grid.extendCellRange(move, { pageSize: pageSize() })
      if (corner) showCorner(corner as GridFocusPosition)
    },
    /** Scrolls a cell a fill reaches into view. */
    showCell: (rowId: string, columnId: string) => {
      const rowIndex = grid
        .getRowsInDisplayOrder()
        .findIndex((row) => row?.id === rowId)
      const row = grid.getRowsInDisplayOrder()[rowIndex]
      const cell = row?.getAllCellsByColumnId()[columnId]
      const columnIndex = grid.getCellSelectionColumnIndexes()[columnId]
      if (!cell || columnIndex === undefined) return
      showCorner({ rowIndex, columnIndex, cell } as GridFocusPosition)
    },
    getHeaderPlace,
    enterHeader: (header: Element, control: HTMLElement) => {
      focus.setEnteredHeader(header)
      control.focus({ preventScroll: true })
    },
    isInHeader: (header: Element) => focus.isInHeader(header),
    leaveHeader: (header: Element) => {
      focus.setEnteredHeader(null)
      ;(header as HTMLElement).focus({ preventScroll: true })
    },
    /** Focuses the header at the place again once it has been redrawn. */
    keepHeader: ({ level, index }: HeaderPlace) =>
      focus.requestHeader({ level, index }),
    /** Moves from a header to the next one, or into the rows; false when the key means no move there. */
    moveFromHeader: (from: HeaderPlace, move: FocusMove | undefined) => {
      const { index, span, level } = from
      const last = layout.columns.length - 1
      const targets: Partial<Record<FocusMove, number>> = {
        left: index - 1,
        right: index + span,
        rowStart: 0,
        dataLeft: 0,
        rowEnd: last,
        dataRight: last,
      }
      const target = move && targets[move]
      if (target !== undefined) {
        moveToHeader(Math.min(last, Math.max(0, target)), level)
      } else if (move === "up") {
        for (let row = level - 1; row >= 1; row--) {
          if (!headerAt(row, index, false)) continue
          moveToHeader(index, row)
          break
        }
      } else if (move === "down") {
        if (level < layout.headerRowCount) moveToHeader(index, level + 1)
        else enterFirstRow(index)
      } else return false
      return true
    },
    /** Moves the Focused Cell to a drawn cell. */
    focusCell: (rowId: string, columnId: string, node: HTMLElement) => {
      grid.setFocusedCell(rowId, columnId)
      focus.setActive(true)
      node.focus({ preventScroll: true })
    },
    /** DOM focus arrived on `target`; focus on the Grid itself passes to a cell or header. */
    handleFocus: (target: HTMLElement, byPointer: boolean) => {
      const root = scrollRef.current
      if (!root?.contains(target)) return
      const within = target.closest('[role="columnheader"]')
      if (!within || !focus.isInHeader(within)) focus.setEnteredHeader(null)
      if (
        inDetailRow(root, target) ||
        target.closest('[role="columnheader"]')
      ) {
        focus.setActive(false)
        return
      }
      if (target !== root) {
        focus.setActive(true)
        // scrolling under the pointer would take the row away from its click
        const clicking = byPointer && isRowNavigation(grid)
        if (position && target.hasAttribute("data-tab-stop") && !clicking) {
          scrollTo(position)
        }
        return
      }
      if (!focus.getIsHoldingFocus() && !byPointer) enter()
    },
    handleBlur: (next: Element | null) => {
      if (scrollRef.current?.contains(next)) return
      focus.setActive(false)
      focus.setEnteredRow(undefined)
    },
  }
}

export type GridFocusMoves = ReturnType<typeof useGridFocus>
