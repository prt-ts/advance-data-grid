import { FormulasExample } from "@/examples/formulas"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("formulas")

export default function FormulasPage() {
  return (
    <ExamplePage slug="formulas">
      <FormulasExample />
    </ExamplePage>
  )
}
