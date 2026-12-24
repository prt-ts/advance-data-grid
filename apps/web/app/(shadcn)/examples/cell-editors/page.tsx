import { CellEditorsExample } from "@/examples/cell-editors"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("cell-editors")

export default function CellEditorsPage() {
  return (
    <ExamplePage slug="cell-editors">
      <CellEditorsExample />
    </ExamplePage>
  )
}
