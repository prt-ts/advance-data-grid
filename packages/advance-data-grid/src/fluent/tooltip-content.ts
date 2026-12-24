/** A Fluent tooltip's content, marked like the shadcn one. */
export const tooltipContent = (label: string) => {
  const content = { children: label, "data-slot": "tooltip-content" }
  return content
}
