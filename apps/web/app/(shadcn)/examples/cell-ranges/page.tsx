import { CellRangesExample } from "@/examples/cell-ranges"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("cell-ranges")

export default function CellRangesPage() {
  return (
    <ExamplePage slug="cell-ranges">
      <CellRangesExample />
    </ExamplePage>
  )
}
