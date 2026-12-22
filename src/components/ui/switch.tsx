import * as React from "react"
import { cn } from "@/lib/utils"
import { Switch as SwitchPrimitive } from "radix-ui"

/**
 * AntiAbeto toggle: ink outline like the rest of the controls, forest track when on.
 * The visible track is 32px tall; a transparent ::before extends the hit area past 44px.
 * State is carried by thumb position as well as colour.
 */
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer group/switch relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-ink p-0.5 transition-colors",
        "before:absolute before:-inset-2 before:content-['']",
        "data-[state=unchecked]:bg-ink/10 hover:data-[state=unchecked]:bg-ink/20",
        "data-[state=checked]:bg-forest hover:data-[state=checked]:bg-pine",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-6 rounded-full border-2 border-ink bg-paper transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-gold data-[state=unchecked]:translate-x-0"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
