import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { SortingExample } from "@/examples/sorting"

export const metadata = exampleMetadata("sorting")

export default function SortingPage() {
  return (
    <ExamplePage slug="sorting">
      <SortingExample />
    </ExamplePage>
  )
}
