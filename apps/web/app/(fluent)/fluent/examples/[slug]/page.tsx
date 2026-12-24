import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { FluentExamplePage } from "@/components/fluent/fluent-example-page"
import { exampleMetadata } from "@/examples/example-page"
import { fluentSlugs, isFluentSlug } from "@/examples/registry"

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export const generateStaticParams = () => fluentSlugs.map((slug) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return exampleMetadata((await params).slug)
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  if (!isFluentSlug(slug)) notFound()
  return <FluentExamplePage slug={slug} />
}
