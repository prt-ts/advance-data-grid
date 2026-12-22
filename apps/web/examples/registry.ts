export interface Example {
  slug: string
  title: string
  description: string
}

export const examples: readonly Example[] = [
  {
    slug: "placeholder",
    title: "Placeholder",
    description: "Holds the page structure until the first Grid example ships.",
  },
]
