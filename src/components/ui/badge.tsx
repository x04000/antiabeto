import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[6px] border-[1.5px] px-2 py-0.5 text-[12px] font-bold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-forest text-cream border-forest",
        secondary: "bg-pine text-cream border-pine",
        destructive: "bg-berry-ink text-white border-berry-ink",
        outline: "border-ink/70 text-ink bg-transparent",
        // Real-status labels only: special edition, popularity, collection state.
        gold: "bg-gold text-ink border-ink",
        berry: "bg-berry text-ink border-ink",
        ghost: "border-transparent bg-ink/8 text-ink",
        link: "text-berry-ink underline-offset-4 border-transparent [a&]:hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
