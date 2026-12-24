import { CellFlashExample } from "@/examples/cell-flash"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("cell-flash")

export default function CellFlashPage() {
  return (
    <ExamplePage slug="cell-flash">
      <CellFlashExample />
    </ExamplePage>
  )
}
