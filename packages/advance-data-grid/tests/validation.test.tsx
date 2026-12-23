import {
  applyEditTransactionToRows,
  DataGrid,
  type CellValidationResult,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useState } from "react"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

import "./host-theme.css"

interface Product {
  id: string
  name: string
  stock: number
}

const products: Product[] = [
  { id: "p1", name: "Lamp", stock: 3 },
  { id: "p2", name: "Chair", stock: 12 },
]

const instantColumns: DataGridColumnDef<Product>[] = [
  {
    accessorKey: "name",
    header: "Name",
    editable: true,
    validate: (value) => (String(value).trim() ? null : "Name is required"),
  },
  {
    accessorKey: "stock",
    header: "Stock",
    dataType: "number",
    editable: true,
    validate: (value) => (Number(value) < 0 ? "Must be 0 or more" : null),
  },
]

const cell = (row: number, column: number) =>
  page.getByRole("row").nth(row).getByRole("gridcell").nth(column)

const announcer = () =>
  page
    .getByRole("grid")
    .element()
    .parentElement!.querySelector(
      '[data-slot="data-grid-validation-announcer"]'
    )!

async function typeInto(row: number, column: number, text: string) {
  await cell(row, column).click()
  await userEvent.keyboard(`${text}{Enter}`)
}

function ControlledProducts({
  columns,
  commitMode,
  onTransaction,
}: {
  columns: DataGridColumnDef<Product>[]
  commitMode?: "batch"
  onTransaction: (transaction: EditTransaction) => void
}) {
  const [rows, setRows] = useState(products)
  return (
    <DataGrid
      aria-label="Products"
      data={rows}
      columns={columns}
      getRowId={(product) => product.id}
      commitMode={commitMode}
      onEditTransaction={(transaction) => {
        onTransaction(transaction)
        setRows((current) =>
          applyEditTransactionToRows(current, transaction, (row) => row.id)
        )
      }}
      style={{ height: 300, width: 400 }}
    />
  )
}

test("an invalid cell shows and announces its error and stays out of a batch save", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <ControlledProducts
      columns={instantColumns}
      commitMode="batch"
      onTransaction={(transaction) => transactions.push(transaction)}
    />
  )

  await typeInto(1, 1, "-2")
  await expect.element(cell(1, 1)).toHaveTextContent("-2")
  await expect.element(cell(1, 1)).toHaveAttribute("aria-invalid", "true")
  await expect
    .element(cell(1, 1))
    .toHaveAccessibleDescription("Must be 0 or more, Unsaved change")
  await expect
    .poll(() => announcer().textContent)
    .toBe("Stock: Must be 0 or more")

  await typeInto(2, 0, "Stool")
  await expect.element(cell(2, 0)).not.toHaveAttribute("aria-invalid")

  await page.getByRole("button", { name: "Save" }).click()
  await expect
    .element(page.getByText("1 change not saved: fix its error first"))
    .toBeVisible()
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        { rowId: "p2", columnId: "name", oldValue: "Chair", newValue: "Stool" },
      ],
    },
  ])
  await expect.element(cell(2, 0)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).toHaveTextContent("-2")

  await typeInto(1, 1, "5")
  await expect.element(cell(1, 1)).not.toHaveAttribute("aria-invalid")
  await expect
    .element(page.getByText("1 change not saved: fix its error first"))
    .not.toBeInTheDocument()
  await page.getByRole("button", { name: "Save" }).click()
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-dirty")
  expect(transactions.slice(1).flatMap((t) => t.changes)).toEqual([
    { rowId: "p1", columnId: "stock", oldValue: 3, newValue: -2 },
    { rowId: "p1", columnId: "stock", oldValue: -2, newValue: 5 },
  ])
})

test("with immediate saving an invalid edit waits in the Draft until it is fixed", async () => {
  const transactions: EditTransaction[] = []
  await render(
    <ControlledProducts
      columns={instantColumns}
      onTransaction={(transaction) => transactions.push(transaction)}
    />
  )

  await typeInto(1, 0, " ")
  await expect.element(cell(1, 0)).toHaveAttribute("aria-invalid", "true")
  await expect.element(cell(1, 0)).toHaveAttribute("title", "Name is required")
  expect(transactions).toEqual([])

  await typeInto(1, 0, "Lantern")
  await expect.element(cell(1, 0)).toHaveTextContent("Lantern")
  await expect.element(cell(1, 0)).not.toHaveAttribute("aria-invalid")
  await expect.element(cell(1, 0)).not.toHaveAttribute("data-dirty")
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [
        {
          rowId: "p1",
          columnId: "name",
          oldValue: "Lamp",
          newValue: "Lantern",
        },
      ],
    },
  ])
})

test("an async check shows a pending state and ignores results of earlier edits", async () => {
  const checks: Array<{
    value: number
    signal: AbortSignal
    resolve: (result: CellValidationResult) => void
  }> = []
  const columns: DataGridColumnDef<Product>[] = [
    { accessorKey: "name", header: "Name" },
    {
      accessorKey: "stock",
      header: "Stock",
      dataType: "number",
      editable: true,
      validate: (value, { signal }) =>
        new Promise((resolve) =>
          checks.push({ value: Number(value), signal, resolve })
        ),
    },
  ]
  const transactions: EditTransaction[] = []
  await render(
    <ControlledProducts
      columns={columns}
      onTransaction={(transaction) => transactions.push(transaction)}
    />
  )

  await typeInto(1, 1, "40")
  await expect.element(cell(1, 1)).toHaveAttribute("aria-busy", "true")
  await expect
    .element(cell(1, 1))
    .toHaveAccessibleDescription("Checking value, Unsaved change")
  await typeInto(1, 1, "7")
  await expect.element(cell(1, 1)).toHaveTextContent("7")
  expect(checks.map((check) => check.value)).toEqual([40, 7])
  expect(checks[0]!.signal.aborted).toBe(true)

  checks[0]!.resolve("Only 10 in the warehouse")
  checks[1]!.resolve(null)
  await expect.element(cell(1, 1)).not.toHaveAttribute("aria-busy")
  await expect.element(cell(1, 1)).not.toHaveAttribute("aria-invalid")
  await expect.element(cell(1, 1)).not.toHaveAttribute("data-dirty")
  await expect.element(cell(1, 1)).toHaveTextContent("7")
  expect(transactions).toEqual([
    {
      source: "edit",
      changes: [{ rowId: "p1", columnId: "stock", oldValue: 3, newValue: 7 }],
    },
  ])

  await typeInto(2, 1, "99")
  await expect.element(cell(2, 1)).toHaveAttribute("aria-busy", "true")
  checks[2]!.resolve("Only 10 in the warehouse")
  await expect.element(cell(2, 1)).toHaveAttribute("aria-invalid", "true")
  await expect
    .poll(() => announcer().textContent)
    .toBe("Stock: Only 10 in the warehouse")
  expect(transactions).toHaveLength(1)
})
