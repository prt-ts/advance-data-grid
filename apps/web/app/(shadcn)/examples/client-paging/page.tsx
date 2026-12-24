import { ClientPagingExample } from "@/examples/client-paging"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("client-paging")

export default function ClientPagingPage() {
  return (
    <ExamplePage slug="client-paging">
      <ClientPagingExample />
    </ExamplePage>
  )
}
