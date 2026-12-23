import { CellMenuExample } from "@/examples/cell-menu"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("cell-menu")

export default function CellMenuPage() {
  return (
    <ExamplePage slug="cell-menu">
      <CellMenuExample />
    </ExamplePage>
  )
}
