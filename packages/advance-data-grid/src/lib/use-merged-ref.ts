import { useCallback, useRef, type Ref } from "react"

type MaybeRef<T> = Ref<T> | undefined

/** One ref callback that sets every ref. It returns no cleanup function, which React 18 would warn about and never call. */
export function useMergedRef<T>(
  a: MaybeRef<T>,
  b: MaybeRef<T>,
  c?: MaybeRef<T>,
  d?: MaybeRef<T>
) {
  const cleanups = useRef<(() => void)[]>([])
  return useCallback(
    (node: T | null) => {
      if (node) {
        cleanups.current = [a, b, c, d].map((ref) => {
          const cleanup = setRef(ref, node)
          return cleanup ?? (() => void setRef(ref, null))
        })
      } else {
        for (const cleanup of cleanups.current) cleanup()
        cleanups.current = []
      }
    },
    [a, b, c, d]
  )
}

function setRef<T>(
  ref: Ref<T> | undefined,
  node: T | null
): (() => void) | undefined {
  if (typeof ref === "function") return ref(node) || undefined
  if (ref) ref.current = node
}
