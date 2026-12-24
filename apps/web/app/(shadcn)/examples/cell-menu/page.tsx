import { CellMenuExample } from "@/examples/cell-menu"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("cell-menu")

export default function CellMenuPage() {
  return (
    <ExamplePage slug="cell-menu">
      <CellMenuExample />
    </ExamplePage>
  )
}
