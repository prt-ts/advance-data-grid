import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { ServerSelectAllExample } from "@/examples/server-select-all"

export const metadata = exampleMetadata("server-select-all")

export default function ServerSelectAllPage() {
  return (
    <ExamplePage slug="server-select-all">
      <ServerSelectAllExample />
    </ExamplePage>
  )
}
