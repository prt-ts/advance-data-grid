import {
  DataGrid,
  type DataGridColumnDef,
  type EditTransaction,
} from "@prt-ts/advance-data-grid"
import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { exportToExcel } from "@prt-ts/advance-data-grid/excel"
import ExcelJS from "exceljs"
import { afterAll, expect, test } from "vitest"
import { cdp, page, userEvent } from "vitest/browser"
import { render, renderHook } from "vitest-browser-react"

const setTimeZone = (timezoneId: string) =>
  (
    cdp() as unknown as {
      send: (method: string, params: object) => Promise<unknown>
    }
  ).send("Emulation.setTimezoneOverride", { timezoneId })

afterAll(() => setTimeZone(""))

interface Order {
  id: string
  due: string
  utc: string
  bad: string
}
const orders: Order[] = [
  { id: "a", due: "2026-03-04", utc: "2026-03-04", bad: "2026-02-31" },
]
const columns: DataGridColumnDef<Order>[] = [
  { accessorKey: "due", header: "Due", dataType: "date", editable: true },
  {
    accessorKey: "utc",
    header: "UTC",
    dataType: "date",
    formatOptions: { timeZone: "UTC" },
    editable: true,
  },
  { accessorKey: "bad", header: "Bad", dataType: "date" },
]

// the Grid keeps its formatters per locale, and each keeps its time zone
test.each([
  ["America/Los_Angeles", "en-US", "Mar 4, 2026", "03/04/2026", -8],
  ["Asia/Kolkata", "en-GB", "4 Mar 2026", "04/03/2026", 5.5],
])(
  "a date stored as text is the day it says in %s",
  async (timeZone, locale, shown, typed, hours) => {
    await setTimeZone(timeZone)
    expect(new Date(2026, 2, 4).getTimezoneOffset()).toBe(hours * -60)

    const transactions: EditTransaction[] = []
    await render(
      <DataGrid
        aria-label="Orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        locale={locale}
        onEditTransaction={(transaction) => transactions.push(transaction)}
        style={{ height: 300, width: 700 }}
      />
    )
    const cell = (index: number) => page.getByRole("gridcell").nth(index)
    await expect.element(cell(0)).toHaveTextContent(shown)
    await expect.element(cell(1)).toHaveTextContent(shown)
    await expect.element(cell(2)).toHaveTextContent("2026-02-31")

    await cell(0).dblClick()
    const popup = page.getByRole("dialog")
    await expect.element(popup.getByRole("textbox")).toHaveValue(typed)
    expect(popup.element().querySelector("[data-selected]")?.textContent).toBe(
      "4"
    )
    // opening it changes nothing
    await userEvent.keyboard("{Enter}")
    await expect.element(popup).not.toBeInTheDocument()
    expect(transactions).toEqual([])

    await cell(0).dblClick()
    await popup.getByRole("button", { name: /March 5,|\b5 March/ }).click()
    await expect.poll(() => transactions).toHaveLength(1)
    expect(transactions[0]!.changes[0]!.newValue).toEqual(new Date(2026, 2, 5))

    // a column that shows UTC gets the picked day in UTC
    await cell(1).dblClick()
    await popup.getByRole("button", { name: /March 5,|\b5 March/ }).click()
    await expect.poll(() => transactions).toHaveLength(2)
    expect(transactions[1]!.changes[0]!.newValue).toEqual(
      new Date(Date.UTC(2026, 2, 5))
    )

    const { result } = await renderHook(() =>
      useDataGrid({ data: orders, columns, locale })
    )
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load((await exportToExcel(result.current)).buffer)
    expect(workbook.worksheets[0]!.getCell("A2").value).toEqual(
      new Date(Date.UTC(2026, 2, 4))
    )
  }
)
