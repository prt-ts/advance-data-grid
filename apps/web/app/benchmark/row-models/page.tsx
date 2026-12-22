import type { Metadata } from "next"

import { BenchmarkPage } from "@/components/benchmark/benchmark-page"
import { MainThreadRowModelBenchmark } from "@/components/benchmark/row-model-benchmark"

export const metadata: Metadata = { title: "Row model benchmark" }

export default function RowModelBenchmarkPage() {
  return (
    <BenchmarkPage
      title="Row model benchmark"
      description="Sort, filter and group 100,000 rows × 100 columns on the main thread with the Grid's features."
    >
      <MainThreadRowModelBenchmark />
    </BenchmarkPage>
  )
}
