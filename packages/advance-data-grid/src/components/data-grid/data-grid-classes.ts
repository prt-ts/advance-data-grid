/** Tints over the background color, so hover, selection and find matches still show. */
export const stripeClass =
  "data-striped:bg-[linear-gradient(var(--data-grid-stripe),var(--data-grid-stripe))]"

/** The line at a cell's end in a bordered Grid, and the one between pinned and scrolling columns. */
export const cellEdgeClass =
  "data-bordered:border-e data-bordered:border-border data-bordered:data-[pinned-edge=start]:shadow-none data-[pinned-edge=start]:shadow-[inset_-1px_0_0_var(--color-border)] data-[pinned-edge=end]:shadow-[inset_1px_0_0_var(--color-border)] rtl:data-[pinned-edge=start]:shadow-[inset_1px_0_0_var(--color-border)] rtl:data-[pinned-edge=end]:shadow-[inset_-1px_0_0_var(--color-border)]"
