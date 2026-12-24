import { FormulasExample } from "@/examples/formulas"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("formulas")

export default function FormulasPage() {
  return (
    <ExamplePage slug="formulas">
      <FormulasExample />
    </ExamplePage>
  )
}
