import { CellEditorsExample } from "@/examples/cell-editors"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("cell-editors")

export default function CellEditorsPage() {
  return (
    <ExamplePage slug="cell-editors">
      <CellEditorsExample />
    </ExamplePage>
  )
}
