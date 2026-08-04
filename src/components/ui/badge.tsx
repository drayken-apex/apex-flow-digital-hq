import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-medium uppercase tracking-[0.12em] backdrop-blur-md transition-colors focus:outline-none",
  {
    variants: {
      variant: {
        default:
          "border-white/20 bg-gradient-to-b from-blue-glow to-primary text-primary-foreground shadow-[inset_0_1px_0_0_oklch(1_0_0/0.3)]",
        secondary:
          "border-white/10 bg-white/[0.06] text-silver shadow-[inset_0_1px_0_0_oklch(1_0_0/0.1)]",
        destructive:
          "border-white/15 bg-gradient-to-b from-destructive/80 to-destructive text-destructive-foreground",
        outline: "border-white/12 bg-transparent text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
