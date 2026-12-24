import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ServerPagingExample } from "@/examples/server-paging"

export const metadata = exampleMetadata("server-paging")

export default function ServerPagingPage() {
  return (
    <ExamplePage slug="server-paging">
      <ServerPagingExample />
    </ExamplePage>
  )
}
