import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { SparklinesExample } from "@/examples/sparklines"

export const metadata = exampleMetadata("sparklines")

export default function SparklinesPage() {
  return (
    <ExamplePage slug="sparklines">
      <SparklinesExample />
    </ExamplePage>
  )
}
