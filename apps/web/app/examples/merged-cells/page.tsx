import { MergedCellsExample } from "@/examples/merged-cells"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("merged-cells")

export default function MergedCellsPage() {
  return (
    <ExamplePage slug="merged-cells">
      <MergedCellsExample />
    </ExamplePage>
  )
}
