import { DetailRowsExample } from "@/examples/detail-rows"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("detail-rows")

export default function DetailRowsPage() {
  return (
    <ExamplePage slug="detail-rows">
      <DetailRowsExample />
    </ExamplePage>
  )
}
