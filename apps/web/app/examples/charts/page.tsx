import { ChartsExample } from "@/examples/charts"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("charts")

export default function ChartsPage() {
  return (
    <ExamplePage slug="charts">
      <ChartsExample />
    </ExamplePage>
  )
}
