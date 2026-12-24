import type { Metadata } from "next"

import { BenchmarkPage } from "@/components/benchmark/benchmark-page"
import { WorkerRowModelBenchmark } from "@/components/benchmark/row-model-benchmark"

export const metadata: Metadata = { title: "Worker row model benchmark" }

export default function WorkerRowModelBenchmarkPage() {
  return (
    <BenchmarkPage
      title="Worker row model benchmark"
      description="Sort, filter and group 100,000 rows × 100 columns in a Web Worker (TanStack's experimental worker row model)."
    >
      <WorkerRowModelBenchmark />
    </BenchmarkPage>
  )
}
