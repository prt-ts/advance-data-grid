import { hasFluentPage } from "@/examples/registry"

/** An example's Fluent page, or its shadcn page when that is the only one. */
export const exampleHref = (slug: string) =>
  hasFluentPage(slug) ? `/fluent/examples/${slug}` : `/examples/${slug}`
