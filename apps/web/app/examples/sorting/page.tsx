import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { SortingExample } from "@/examples/sorting"

export const metadata = exampleMetadata("sorting")

export default function SortingPage() {
  return (
    <ExamplePage slug="sorting">
      <SortingExample />
    </ExamplePage>
  )
}
