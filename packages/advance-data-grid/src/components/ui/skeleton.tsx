import { cn } from "cn"
import { forwardRef } from "@/lib/forward-ref"

const Skeleton = forwardRef(function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-2xl bg-muted", className)}
      {...props}
    />
  )
})

export { Skeleton }
