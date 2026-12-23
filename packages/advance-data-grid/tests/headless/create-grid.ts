import { constructTable, type RowData } from "@tanstack/react-table"
import { storeReactivityBindings } from "@tanstack/table-core/store-reactivity-bindings"

import {
  dataGridFeatures,
  type DataGridInstance,
  type DataGridOptions,
} from "@/headless/features"

/** A Grid without React or a page, for testing the headless modules. */
export function createGrid<TData extends RowData>(
  options: DataGridOptions<TData>
) {
  return constructTable({
    ...options,
    data: options.data ?? [],
    features: {
      ...dataGridFeatures,
      coreReactivityFeature: storeReactivityBindings(),
    },
  } as unknown as Parameters<
    typeof constructTable
  >[0]) as unknown as DataGridInstance<TData, unknown>
}
