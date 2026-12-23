import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { PivotPanelExample } from "@/examples/pivot-panel"

export const metadata = exampleMetadata("pivot-panel")

export default function PivotPanelPage() {
  return (
    <ExamplePage slug="pivot-panel">
      <PivotPanelExample />
    </ExamplePage>
  )
}
