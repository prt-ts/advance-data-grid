import { FluentProvider, webLightTheme } from "@fluentui/react-components"
import {
  DataGridBody,
  DataGridHeader,
  DataGridPivotPanel,
  DataGridRoot,
  useDataGrid,
  type DataGridColumnDef,
} from "@prt-ts/advance-data-grid/fluent"
import { expect, test } from "vitest"
import { page, userEvent } from "vitest/browser"
import { render } from "vitest-browser-react"

interface Sale {
  id: string
  region: string
  product: string
  units: number
}

const sales: Sale[] = [
  { id: "1", region: "North", product: "Lamp", units: 3 },
  { id: "2", region: "South", product: "Chair", units: 5 },
  { id: "3", region: "North", product: "Lamp", units: 7 },
]

const columns: DataGridColumnDef<Sale>[] = [
  { accessorKey: "region", header: "Region" },
  { accessorKey: "product", header: "Product" },
  { accessorKey: "units", header: "Units", dataType: "number" },
]

function Sales() {
  const grid = useDataGrid({
    data: sales,
    columns,
    getRowId: (sale) => sale.id,
  })
  return (
    <FluentProvider theme={webLightTheme}>
      <DataGridRoot grid={grid} aria-label="Sales" style={{ height: 260 }}>
        <DataGridHeader />
        <DataGridBody />
      </DataGridRoot>
      <DataGridPivotPanel grid={grid} />
    </FluentProvider>
  )
}

const chips = (area: string) =>
  page
    .getByRole("list", { name: area })
    .getByRole("listitem")
    .elements()
    .map((chip) => chip.getAttribute("data-column-id"))

test("the Pivot Panel on its own builds a pivot, picks an Aggregation and takes a column out again", async () => {
  await render(<Sales />)
  await page.getByRole("checkbox", { name: "Pivot Mode" }).click()
  const toggle = page.getByRole("button", { name: "Group rows by Region" })
  await toggle.click()
  await expect.element(toggle).toHaveAttribute("aria-pressed", "true")
  await page.getByRole("button", { name: "Pivot by Product" }).click()
  await page.getByRole("button", { name: "Add Units to values" }).click()

  expect(chips("Row groups")).toEqual(["region"])
  await expect
    .element(page.getByRole("columnheader", { name: "Lamp" }))
    .toBeVisible()
  await expect
    .element(page.getByRole("gridcell", { name: "10" }).first())
    .toBeVisible()

  await userEvent.selectOptions(
    page.getByRole("combobox", { name: "Aggregation for Units" }),
    "max"
  )
  await expect
    .element(page.getByRole("columnheader", { name: "Max of Units" }).first())
    .toBeVisible()

  await page
    .getByRole("button", { name: "Remove Product from Column labels" })
    .click()
  await expect
    .element(page.getByRole("columnheader", { name: "Lamp" }))
    .not.toBeInTheDocument()
})
