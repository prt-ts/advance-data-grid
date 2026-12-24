import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { LoadingAndEmptyStatesExample } from "@/examples/loading-and-empty-states"

export const metadata = exampleMetadata("loading-and-empty-states")

export default function LoadingAndEmptyStatesPage() {
  return (
    <ExamplePage slug="loading-and-empty-states">
      <LoadingAndEmptyStatesExample />
    </ExamplePage>
  )
}
