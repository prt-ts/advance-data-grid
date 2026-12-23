import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { FullLayoutExample } from "@/examples/full-layout"

export const metadata = exampleMetadata("full-layout")

export default function FullLayoutPage() {
  return (
    <ExamplePage slug="full-layout">
      <FullLayoutExample />
    </ExamplePage>
  )
}
