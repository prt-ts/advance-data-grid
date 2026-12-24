import { DetailRowsExample } from "@/examples/detail-rows"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("detail-rows")

export default function DetailRowsPage() {
  return (
    <ExamplePage slug="detail-rows">
      <DetailRowsExample />
    </ExamplePage>
  )
}
