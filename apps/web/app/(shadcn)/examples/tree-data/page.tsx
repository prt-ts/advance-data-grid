import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { TreeDataExample } from "@/examples/tree-data"

export const metadata = exampleMetadata("tree-data")

export default function TreeDataPage() {
  return (
    <ExamplePage slug="tree-data">
      <TreeDataExample />
    </ExamplePage>
  )
}
