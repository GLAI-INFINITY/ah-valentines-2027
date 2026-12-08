"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "error" | "info" | "outline" | "champagne";
  size?: "sm" | "md" | "lg";
  dot?: boolean;
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", size = "md", dot = false, children, ...props }, ref) => {
    const variants = {
      default: "bg-burgundy-100 text-burgundy-800 dark:bg-burgundy-900 dark:text-burgundy-100",
      success: "bg-success-500/10 text-success-600 dark:text-success-400",
      warning: "bg-warning-500/10 text-warning-600 dark:text-warning-400",
      error: "bg-error-500/10 text-error-600 dark:text-error-400",
      info: "bg-info-500/10 text-info-600 dark:text-info-400",
      outline: "border border-border-primary text-fg-secondary bg-transparent",
      champagne: "bg-champagne-100 text-champagne-800 dark:bg-champagne-900 dark:text-champagne-100",
    };

    const sizes = {
      sm: "px-2 py-0.5 text-xs gap-1",
      md: "px-2.5 py-1 text-sm gap-1.5",
      lg: "px-3 py-1.5 text-base gap-2",
    };

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center font-medium rounded-full",
          "transition-colors duration-200",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              "rounded-full flex-shrink-0",
              size === "sm" && "h-1.5 w-1.5",
              size === "md" && "h-2 w-2",
              size === "lg" && "h-2.5 w-2.5",
              variant === "default" && "bg-burgundy-500",
              variant === "success" && "bg-success-500",
              variant === "warning" && "bg-warning-500",
              variant === "error" && "bg-error-500",
              variant === "info" && "bg-info-500",
              variant === "outline" && "bg-fg-muted",
              variant === "champagne" && "bg-champagne-500",
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";

export { Badge };