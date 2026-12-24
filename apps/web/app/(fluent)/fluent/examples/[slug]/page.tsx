import type { Metadata } from "next"

import { FluentExamplePage } from "@/components/fluent/fluent-example-page"
import { exampleMetadata, findExample } from "@/examples/find-example"
import { examples, hasFluentPage } from "@/examples/registry"

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export const generateStaticParams = () =>
  examples
    .filter(({ slug }) => hasFluentPage(slug))
    .map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return exampleMetadata((await params).slug)
}

export default async function Page({ params }: Props) {
  return <FluentExamplePage example={findExample((await params).slug)} />
}
