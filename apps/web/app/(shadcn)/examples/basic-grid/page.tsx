import { BasicGridExample } from "@/examples/basic-grid"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("basic-grid")

export default function BasicGridPage() {
  return (
    <ExamplePage slug="basic-grid">
      <BasicGridExample />
    </ExamplePage>
  )
}
