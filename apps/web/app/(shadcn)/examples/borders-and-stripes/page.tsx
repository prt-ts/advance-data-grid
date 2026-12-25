import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { BordersAndStripesExample } from "@/examples/borders-and-stripes"

export const metadata = exampleMetadata("borders-and-stripes")

export default function BordersAndStripesPage() {
  return (
    <ExamplePage slug="borders-and-stripes">
      <BordersAndStripesExample />
    </ExamplePage>
  )
}
