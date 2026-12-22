import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] text-[15px] font-bold whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-150 select-none disabled:opacity-55 disabled:shadow-none disabled:translate-0 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        // Primary CTA: brand red sticker with ink text (4.7:1) and a hard offset shadow.
        default:
          "bg-berry text-ink border-2 border-ink shadow-[4px_4px_0_var(--ink)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_var(--ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_var(--ink)]",
        forest:
          "bg-forest text-cream border-2 border-ink shadow-[4px_4px_0_var(--ink)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_var(--ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_var(--ink)]",
        gold:
          "bg-gold text-ink border-2 border-ink shadow-[4px_4px_0_var(--ink)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_var(--ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_var(--ink)]",
        destructive:
          "bg-berry-ink text-white border-2 border-ink hover:bg-[#8f3125] active:translate-y-px",
        outline:
          "bg-paper text-ink border-2 border-ink shadow-[2px_2px_0_var(--ink)] hover:bg-muted active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        secondary:
          "bg-pine text-cream border-2 border-transparent hover:bg-forest active:translate-y-px",
        ghost: "text-ink hover:bg-ink/8 active:bg-ink/12",
        link: "text-berry-ink underline underline-offset-4 decoration-2 hover:decoration-berry px-0",
      },
      size: {
        default: "h-11 px-5 has-[>svg]:px-4",
        sm: "h-11 gap-1.5 px-3.5 text-sm has-[>svg]:px-3",
        lg: "h-14 px-7 text-lg has-[>svg]:px-6",
        xl: "h-16 px-8 text-xl font-shout tracking-normal has-[>svg]:px-7",
        icon: "size-11",
        "icon-sm": "size-10",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
