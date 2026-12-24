import type { DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { sampleFields, type SampleRow } from "@workspace/sample-data"

export const orderColumns: DataGridColumnDef<SampleRow>[] = [
  { accessorKey: "id", header: "Order", size: 110 },
  ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
    accessorKey: field.key,
    header: field.header,
    dataType: field.dataType,
    size: field.dataType === "datetime" ? 200 : 150,
  })),
]
