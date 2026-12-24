import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { SparklinesExample } from "@/examples/sparklines"

export const metadata = exampleMetadata("sparklines")

export default function SparklinesPage() {
  return (
    <ExamplePage slug="sparklines">
      <SparklinesExample />
    </ExamplePage>
  )
}
