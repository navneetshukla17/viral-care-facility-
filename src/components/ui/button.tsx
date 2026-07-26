import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground font-bold hover:bg-primary/90 shadow-none border-none",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-none border-none",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground shadow-none",
        secondary:
          "bg-primary text-primary-foreground font-bold hover:bg-primary/80 shadow-none border-none",
        ghost: "hover:bg-accent hover:text-accent-foreground shadow-none",
        link: "text-foreground font-normal underline decoration-solid hover:text-foreground/80 shadow-none bg-transparent rounded-none p-0 min-w-0 min-h-0",
      },
      size: {
        default: "px-[24px] py-[8px] min-w-[152px] min-h-[38px] rounded-[16px]",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-[16px] px-8",
        icon: "h-10 w-10 rounded-[16px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
