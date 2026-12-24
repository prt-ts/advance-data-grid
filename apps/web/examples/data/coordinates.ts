import type { DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"

interface Coordinate {
  index: number
}

export const coordinateColumns: DataGridColumnDef<Coordinate>[] = Array.from(
  { length: 100 },
  (_, column) => ({
    id: `column-${column + 1}`,
    header: `Column ${column + 1}`,
    size: 120,
    accessorFn: (row: Coordinate) => `R${row.index + 1} C${column + 1}`,
  })
)

export const makeCoordinates = () =>
  Array.from({ length: 100_000 }, (_, index) => ({ index }))
