import {
  DataGridAdvancedFilter,
  DataGridBody,
  DataGridCell,
  DataGridColumnMenuButton,
  DataGridColumnResizeHandle,
  DataGridColumnsPanel,
  DataGridConditionFilter,
  DataGridDetailRow,
  DataGridDraftActions,
  DataGridEmptyState,
  DataGridFilterRow,
  DataGridFilterRowCell,
  DataGridFiltersPanel,
  DataGridFind,
  DataGridFrame,
  DataGridGrandTotalCell,
  DataGridGrandTotalRow,
  DataGridGroupPanel,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridHistoryActions,
  DataGridPagination,
  DataGridPivotPanel,
  DataGridQuickSearch,
  DataGridRoot,
  DataGridRow,
  DataGridRowCheckbox,
  DataGridRowDragHandle,
  DataGridRowEditActions,
  DataGridRowExpander,
  DataGridRowsError,
  DataGridSelectAllCheckbox,
  DataGridSetFilter,
  DataGridSidePanel,
  DataGridSkeletonCell,
  DataGridSkeletonRow,
  DataGridStatusBar,
  DataGridToolbar,
  Sparkline,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid"
import { DataGridChart } from "@prt-ts/advance-data-grid/charts"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { useState, type ComponentProps } from "react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Order {
  id: string
  product: string
  quantity: number
}

const orders: Order[] = [
  { id: "a", product: "Red Lamp", quantity: 3 },
  { id: "b", product: "Quiet Chair", quantity: 12 },
]

const oneOrder = orders.slice(0, 1)

const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "product", header: "Product", dataType: "text" },
  { accessorKey: "quantity", header: "Quantity", dataType: "number" },
]

const refWarnings: string[] = []

beforeEach(() => {
  refWarnings.length = 0
  const original = console.error
  vi.spyOn(console, "error").mockImplementation((...args) => {
    if (/\brefs?\b/.test(String(args[0]))) refWarnings.push(String(args[0]))
    else original(...args)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  expect(refWarnings).toEqual([])
})

/** A ref for each name; `nodes` holds what each one was last given. */
function trackRefs() {
  const nodes = new Map<string, Element | null>()
  const refs = new Map<string, (node: Element | null) => void>()
  const ref = (name: string) => {
    if (!refs.has(name)) {
      nodes.set(name, null)
      refs.set(name, (node) => void nodes.set(name, node))
    }
    return refs.get(name)!
  }
  const missing = () =>
    [...nodes].filter(([, node]) => !node).map(([name]) => name)
  const attached = () =>
    [...nodes].filter(([, node]) => node).map(([name]) => name)
  return { nodes, ref, missing, attached }
}

function useOrders(
  options: Partial<Parameters<typeof useDataGrid<Order>>[0]> = {}
) {
  return useDataGrid<Order>({
    data: orders,
    columns,
    getRowId: (order) => order.id,
    ...options,
  })
}

test("a ref on each building block gets its element, and null when it unmounts", async () => {
  const { nodes, ref, missing, attached } = trackRefs()

  function Blocks() {
    const grid = useOrders({
      enableRowSelection: true,
      enableRowDragging: true,
      enablePagination: true,
      enableFilterRow: true,
      grandTotalRow: "bottom",
      renderDetailRow: () => "Details",
      initialState: { expanded: { a: true } },
    })
    const [product] = grid.getAllLeafColumns()
    return (
      <DataGridFrame ref={ref("Frame")}>
        <DataGridRoot
          ref={ref("Root")}
          grid={grid}
          aria-label="Orders"
          style={{ height: 400, width: 800 }}
          toolbar={
            <DataGridToolbar ref={ref("Toolbar")}>
              <DataGridQuickSearch ref={ref("QuickSearch")} />
              <DataGridHistoryActions ref={ref("HistoryActions")} />
              <DataGridDraftActions ref={ref("DraftActions")} />
              <DataGridSelectAllCheckbox
                ref={ref("SelectAllCheckbox")}
                grid={grid}
              />
              <DataGridGroupPanel ref={ref("GroupPanel")} />
            </DataGridToolbar>
          }
        >
          <DataGridHeader
            ref={ref("Header")}
            filterRow={
              <DataGridFilterRow ref={ref("FilterRow")}>
                {(column) => (
                  <DataGridFilterRowCell
                    ref={ref("FilterRowCell")}
                    column={column}
                  />
                )}
              </DataGridFilterRow>
            }
          >
            {(header) => (
              <DataGridHeaderCell ref={ref("HeaderCell")} header={header}>
                <DataGridColumnMenuButton
                  ref={ref("ColumnMenuButton")}
                  header={header}
                />
                <DataGridColumnResizeHandle
                  ref={ref("ColumnResizeHandle")}
                  header={header}
                />
              </DataGridHeaderCell>
            )}
          </DataGridHeader>
          <DataGridBody
            ref={ref("Body")}
            grandTotalRow={
              <DataGridGrandTotalRow ref={ref("GrandTotalRow")}>
                {(column) => (
                  <DataGridGrandTotalCell
                    ref={ref("GrandTotalCell")}
                    column={column}
                  />
                )}
              </DataGridGrandTotalRow>
            }
            detailRow={(row) => (
              <DataGridDetailRow ref={ref("DetailRow")} row={row} />
            )}
          >
            {(row) => (
              <DataGridRow ref={ref("Row")} row={row}>
                {(cell) => (
                  <DataGridCell ref={ref("Cell")} cell={cell}>
                    <DataGridRowCheckbox ref={ref("RowCheckbox")} row={row} />
                    <DataGridRowDragHandle
                      ref={ref("RowDragHandle")}
                      row={row}
                    />
                    <DataGridRowExpander ref={ref("RowExpander")} row={row} />
                  </DataGridCell>
                )}
              </DataGridRow>
            )}
          </DataGridBody>
          <DataGridEmptyState ref={ref("EmptyState")} reason="no-rows" />
          <DataGridRowsError
            ref={ref("RowsError")}
            startRow={0}
            endRow={1}
            ariaRowIndex={2}
          />
        </DataGridRoot>
        <DataGridStatusBar ref={ref("StatusBar")} grid={grid} />
        <DataGridPagination ref={ref("Pagination")} grid={grid} />
        <DataGridSidePanel ref={ref("SidePanel")} grid={grid} />
        <DataGridColumnsPanel ref={ref("ColumnsPanel")} grid={grid} />
        <DataGridFiltersPanel ref={ref("FiltersPanel")} grid={grid} />
        <DataGridPivotPanel ref={ref("PivotPanel")} grid={grid} />
        <DataGridAdvancedFilter ref={ref("AdvancedFilter")} grid={grid} />
        <DataGridConditionFilter
          ref={ref("ConditionFilter")}
          column={product!}
        />
        <DataGridSetFilter ref={ref("SetFilter")} column={product!} />
        <DataGridChart ref={ref("Chart")} grid={grid} />
        <Sparkline ref={ref("Sparkline")} values={[1, 2]} />
      </DataGridFrame>
    )
  }

  const screen = await render(<Blocks />)
  await expect.poll(missing).toEqual([])
  expect(nodes.size).toBe(36)
  for (const [name, node] of nodes) expect(node, name).toBeInstanceOf(Element)

  await screen.unmount()
  expect(attached()).toEqual([])
})

test("a ref works on the parts that only show in some states", async () => {
  const { nodes, ref, missing, attached } = trackRefs()

  function Blocks() {
    const grid = useOrders({ editMode: "row", data: oneOrder })
    return (
      <>
        <button onClick={() => grid.openFind()}>Open find</button>
        <DataGridRowEditActions ref={ref("RowEditActions")} grid={grid} />
        <DataGridRoot
          grid={grid}
          aria-label="Orders"
          style={{ height: 300, width: 600 }}
          find={<DataGridFind ref={ref("Find")} />}
        >
          <DataGridHeader />
          <DataGridBody>
            {() => (
              <DataGridSkeletonRow ref={ref("SkeletonRow")}>
                {(column) => (
                  <DataGridSkeletonCell
                    ref={ref("SkeletonCell")}
                    column={column}
                  />
                )}
              </DataGridSkeletonRow>
            )}
          </DataGridBody>
        </DataGridRoot>
      </>
    )
  }

  const screen = await render(<Blocks />)
  await screen.getByRole("button", { name: "Open find" }).click()
  await expect.poll(missing).toEqual([])
  expect(nodes.size).toBe(4)

  await screen.unmount()
  expect(attached()).toEqual([])
})

function HeaderRefGrid({
  headerRef,
  rowRef,
}: {
  headerRef?: ComponentProps<typeof DataGridHeaderCell>["ref"]
  rowRef?: ComponentProps<typeof DataGridRow>["ref"]
}) {
  const grid = useOrders()
  return (
    <DataGridRoot
      grid={grid}
      aria-label="Orders"
      style={{ height: 300, width: 600 }}
    >
      <DataGridHeader>
        {(header) => <DataGridHeaderCell ref={headerRef} header={header} />}
      </DataGridHeader>
      <DataGridBody>
        {(row) => <DataGridRow ref={rowRef} row={row} />}
      </DataGridBody>
    </DataGridRoot>
  )
}

test("a header cell with a consumer's ref can still be moved", async () => {
  const received = vi.fn()
  const screen = await render(<HeaderRefGrid headerRef={received} />)
  const headers = () =>
    screen
      .getByRole("columnheader")
      .elements()
      .map((header) => header.textContent)
  const product = screen.getByRole("columnheader", { name: "Product" })
  await expect.element(product).toBeVisible()

  ;(product.element() as HTMLElement).focus()
  await userEvent.keyboard(" ")
  await expect.element(product).toHaveAttribute("data-dragging")
  await userEvent.keyboard("{ArrowRight}")
  await expect
    .element(screen.getByRole("columnheader", { name: "Quantity" }))
    .toHaveAttribute("data-drop-position")
  await userEvent.keyboard(" ")

  await expect.poll(headers).toEqual(["Quantity", "Product"])
  expect(received).toHaveBeenCalledWith(expect.any(HTMLElement))
})

test("a ref callback that returns a cleanup function has it called once, when the row unmounts", async () => {
  const cleanup = vi.fn()
  const received: (Element | null)[] = []
  const rowRef = (node: Element | null) => {
    received.push(node)
    return cleanup
  }
  const screen = await render(<HeaderRefGrid rowRef={rowRef} />)
  await expect
    .element(screen.getByRole("gridcell", { name: "Red Lamp" }))
    .toBeVisible()
  expect(received).toHaveLength(orders.length)
  expect(cleanup).not.toHaveBeenCalled()

  await screen.unmount()
  expect(cleanup).toHaveBeenCalledTimes(orders.length)
  expect(received).not.toContain(null)
})

test("a ref that changes moves from the old callback to the new one", async () => {
  const first = vi.fn()
  const second = vi.fn()
  function Swapping() {
    const [swapped, setSwapped] = useState(false)
    return (
      <>
        <button onClick={() => setSwapped(true)}>Swap</button>
        <HeaderRefGrid rowRef={swapped ? second : first} />
      </>
    )
  }
  const screen = await render(<Swapping />)
  await screen.getByRole("button", { name: "Swap" }).click()

  await expect.poll(() => second.mock.calls.length).toBe(orders.length)
  expect(first).toHaveBeenLastCalledWith(null)
  expect(second).not.toHaveBeenCalledWith(null)
})

test("building blocks keep the row type", () => {
  const grid = {} as ReturnType<typeof useDataGrid<Order>>
  const typeCheck = () => (
    <DataGridBody<Order>>
      {(row) => {
        const quantity: number = row.original.quantity
        // @ts-expect-error -- orders have no such field
        void row.original.missing
        return <DataGridRow<Order> key={quantity} row={row} />
      }}
    </DataGridBody>
  )
  // @ts-expect-error -- a row belongs to the grid, not the raw data
  const wrongRow = () => <DataGridRow<Order> row={orders[0]} />

  expect([grid, typeCheck, wrongRow]).toHaveLength(3)
})
