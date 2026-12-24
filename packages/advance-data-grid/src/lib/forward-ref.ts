import { forwardRef as reactForwardRef, type ReactNode } from "react"

/**
 * React's `forwardRef`, keeping the component's type parameters. The component reads `ref` from its props, as in React 19.
 * The name matters: React's lint rules only check inside components wrapped in `memo` or `forwardRef`.
 */
export function forwardRef<TComponent extends (props: never) => ReactNode>(
  component: TComponent
): TComponent {
  const render = component as unknown as (props: object) => ReactNode
  const forwarded = reactForwardRef<unknown, object>((props, ref) =>
    render(ref ? { ...props, ref } : props)
  )
  forwarded.displayName = component.name
  return forwarded as unknown as TComponent
}
