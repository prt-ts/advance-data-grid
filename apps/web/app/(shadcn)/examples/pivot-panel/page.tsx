import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { PivotPanelExample } from "@/examples/pivot-panel"

export const metadata = exampleMetadata("pivot-panel")

export default function PivotPanelPage() {
  return (
    <ExamplePage slug="pivot-panel">
      <PivotPanelExample />
    </ExamplePage>
  )
}
