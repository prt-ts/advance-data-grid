import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { RowNavigationExample } from "@/examples/row-navigation"

export const metadata = exampleMetadata("row-navigation")

export default function RowNavigationPage() {
  return (
    <ExamplePage slug="row-navigation">
      <RowNavigationExample />
    </ExamplePage>
  )
}
