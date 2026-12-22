import { BasicGridExample } from "@/examples/basic-grid"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("basic-grid")

export default function BasicGridPage() {
  return (
    <ExamplePage slug="basic-grid">
      <BasicGridExample />
    </ExamplePage>
  )
}
