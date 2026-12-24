import { MergedCellsExample } from "@/examples/merged-cells"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("merged-cells")

export default function MergedCellsPage() {
  return (
    <ExamplePage slug="merged-cells">
      <MergedCellsExample />
    </ExamplePage>
  )
}
