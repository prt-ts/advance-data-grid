"use client"

import { downloadWranglerExcel } from "@prt-ts/advance-data-grid/excel"
import { MonacoJsonView } from "@prt-ts/advance-data-grid/monaco"
import {
  builtInWranglerOperations,
  wranglerRecords,
  type DataWranglerInstance,
  type WranglerOperation,
  type WranglerSheet,
} from "@prt-ts/advance-data-grid/wrangler"
import { useState } from "react"

import { makeOrders } from "@/examples/nested-orders"
import { Button, DataWrangler } from "@/examples/ui"

/** An operation of your own: its form, what it does, and the same in pandas. */
const hideEmailNames: WranglerOperation = {
  id: "hideEmailNames",
  label: "Hide email names",
  category: "Privacy",
  description: "Replace what is before the @ with stars.",
  params: [
    { kind: "column", name: "column", label: "Column", types: ["text"] },
  ],
  apply: (table, { column }) => ({
    ...table,
    columns: table.columns.map((item) =>
      item.name === column
        ? {
            ...item,
            values: item.values.map((value) =>
              typeof value === "string"
                ? value.replace(/^[^@]+@/, "***@")
                : value
            ),
          }
        : item
    ),
  }),
  describe: ({ column }) => `Hide email names in "${String(column)}"`,
  toPandas: ({ column }) => {
    const name = JSON.stringify(column)
    return [
      `df[${name}] = df[${name}].str.replace(r"^[^@]+@", "***@", regex=True)`,
    ]
  },
}

const operations = [hideEmailNames, ...builtInWranglerOperations]

const workbook: WranglerSheet[] = [
  {
    name: "Contacts",
    data: makeOrders(4).map(({ customer: { name, email, vip } }) => ({
      name,
      email,
      vip,
    })),
  },
  {
    name: "Orders",
    data: makeOrders(120),
    steps: [
      {
        id: "step-1",
        operation: "sort",
        params: { column: "total", direction: "descending" },
      },
    ],
  },
]

export function DataWranglerWorkbookExample() {
  const [message, setMessage] = useState("")

  const save = (wrangler: DataWranglerInstance, ids: readonly string[]) => {
    // here you would send the rows to your server
    const saved = wrangler
      .getSheetTables()
      .filter(({ id }) => ids.includes(id!))
      .map(({ name, table }) => `${name} (${wranglerRecords(table).length})`)
    ids.forEach((id) => wrangler.markSaved(id))
    setMessage(`Saved ${saved.join(", ")}`)
  }
  return (
    <DataWrangler
      aria-label="Workbook"
      sheets={workbook}
      operations={operations}
      removableSheets
      fileName="workbook.csv"
      excel={downloadWranglerExcel}
      jsonView={MonacoJsonView}
      sheetMenuItems={(sheet, wrangler) => [
        {
          id: "save",
          label: "Save sheet",
          disabled: !sheet.changed && !sheet.added,
          onSelect: () => save(wrangler, [sheet.id]),
        },
        {
          id: "download",
          label: "Download as Excel",
          onSelect: () => {
            const tables = wrangler
              .getSheetTables()
              .filter(({ id }) => id === sheet.id)
            void downloadWranglerExcel(tables, {
              fileName: `${sheet.name}.xlsx`,
            })
          },
        },
        {
          id: "copy",
          label: "Copy to a new sheet",
          onSelect: () => {
            const { table } = wrangler
              .getSheetTables()
              .find(({ id }) => id === sheet.id)!
            wrangler.addSheet({
              name: `${sheet.name} copy`,
              data: wranglerRecords(table),
            })
          },
        },
      ]}
      actions={(wrangler) => (
        <>
          <span role="status">{message}</span>
          <Button
            disabled={!wrangler.sheets.some(({ changed }) => changed)}
            onClick={() =>
              save(
                wrangler,
                wrangler.sheets
                  .filter(({ changed }) => changed)
                  .map(({ id }) => id)
              )
            }
          >
            Save all
          </Button>
        </>
      )}
    />
  )
}
