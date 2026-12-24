import { FooterTemplatesExample } from "@/examples/footer-templates"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("footer-templates")

export default function FooterTemplatesPage() {
  return (
    <ExamplePage slug="footer-templates">
      <FooterTemplatesExample />
    </ExamplePage>
  )
}
