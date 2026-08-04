import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Button — machined control surface. Every variant carries an inner top light,
 * a slow foil sheen on hover, and a precision focus ring, so the same premium
 * finish lands on every page of the site without per-page work.
 */
const buttonVariants = cva(
  "lux-control inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium tracking-[-0.01em] cursor-pointer disabled:pointer-events-none disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-blue-glow to-primary text-primary-foreground border border-white/15 shadow-[inset_0_1px_0_0_oklch(1_0_0/0.35),0_12px_28px_-14px_oklch(0.62_0.215_252/0.85)] hover:shadow-[inset_0_1px_0_0_oklch(1_0_0/0.45),0_18px_38px_-14px_oklch(0.62_0.215_252/0.95)]",
        destructive:
          "bg-gradient-to-b from-destructive/90 to-destructive text-destructive-foreground border border-white/12 shadow-[inset_0_1px_0_0_oklch(1_0_0/0.25),0_12px_26px_-16px_oklch(0.62_0.22_25/0.8)]",
        outline:
          "border border-white/12 bg-white/[0.035] text-foreground backdrop-blur-md shadow-[inset_0_1px_0_0_oklch(1_0_0/0.1),0_10px_26px_-18px_oklch(0_0_0/0.9)] hover:border-primary/40 hover:bg-white/[0.06] hover:text-foreground",
        secondary:
          "border border-white/10 bg-gradient-to-b from-white/[0.09] to-white/[0.02] text-secondary-foreground shadow-[inset_0_1px_0_0_oklch(1_0_0/0.12),0_10px_24px_-18px_oklch(0_0_0/0.9)] hover:border-white/20",
        ghost: "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9.5 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-xl px-8 text-[0.95rem]",
        icon: "h-9.5 w-9.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
