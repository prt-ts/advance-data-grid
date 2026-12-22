import {
  createFilteredRowModel,
  createGroupedRowModel,
  createSortedRowModel,
  tableFeatures,
} from "@tanstack/react-table"
import { initTableWorker } from "@tanstack/react-table/experimental-worker-plugin"

import {
  benchmarkColumns,
  processingFeatures,
} from "@/components/benchmark/benchmark-table"

const features = tableFeatures({
  ...processingFeatures,
  filteredRowModel: createFilteredRowModel(),
  groupedRowModel: createGroupedRowModel(),
  sortedRowModel: createSortedRowModel(),
})

initTableWorker({
  features,
  columns: benchmarkColumns,
})
