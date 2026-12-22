import { CellFlashExample } from "@/examples/cell-flash"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("cell-flash")

export default function CellFlashPage() {
  return (
    <ExamplePage slug="cell-flash">
      <CellFlashExample />
    </ExamplePage>
  )
}
