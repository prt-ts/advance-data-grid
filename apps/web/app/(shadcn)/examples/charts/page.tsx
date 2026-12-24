import { ChartsExample } from "@/examples/charts"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("charts")

export default function ChartsPage() {
  return (
    <ExamplePage slug="charts">
      <ChartsExample />
    </ExamplePage>
  )
}
