import type { Metadata } from "next"

import { examples } from "@/examples/registry"

export function findExample(slug: string) {
  const example = examples.find((entry) => entry.slug === slug)
  if (!example) throw new Error(`No example registered for "${slug}"`)
  return example
}

export function exampleMetadata(slug: string): Metadata {
  const { title, description } = findExample(slug)
  return { title, description }
}
