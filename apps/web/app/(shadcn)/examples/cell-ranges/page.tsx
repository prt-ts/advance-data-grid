import { CellRangesExample } from "@/examples/cell-ranges"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("cell-ranges")

export default function CellRangesPage() {
  return (
    <ExamplePage slug="cell-ranges">
      <CellRangesExample />
    </ExamplePage>
  )
}
