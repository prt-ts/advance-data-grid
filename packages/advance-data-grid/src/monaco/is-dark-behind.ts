/** Whether the first background behind `element` is dark, whatever way its color is written. */
export function isDarkBehind(element: Element): boolean {
  const context = Object.assign(document.createElement("canvas"), {
    width: 1,
    height: 1,
  }).getContext("2d", { willReadFrequently: true })
  if (!context) return false
  for (let at: Element | null = element; at; at = at.parentElement) {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = getComputedStyle(at).backgroundColor
    context.fillRect(0, 0, 1, 1)
    const [red = 0, green = 0, blue = 0, alpha = 0] = context.getImageData(
      0,
      0,
      1,
      1
    ).data
    if (alpha > 127) return red * 0.299 + green * 0.587 + blue * 0.114 < 128
  }
  return false
}
