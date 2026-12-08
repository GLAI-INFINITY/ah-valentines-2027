"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive" | "champagne";
  size?: "sm" | "md" | "lg" | "xl";
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      icon,
      iconPosition = "left",
      fullWidth = false,
      disabled,
      children,
      asChild = false,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none";

    const variants = {
      primary:
        "bg-burgundy-600 text-white hover:bg-burgundy-700 focus-visible:ring-burgundy-500 active:bg-burgundy-800 shadow-sm",
      secondary:
        "bg-rose-500 text-white hover:bg-rose-600 focus-visible:ring-rose-500 active:bg-rose-700 shadow-sm",
      outline:
        "border-2 border-burgundy-600 text-burgundy-600 hover:bg-burgundy-50 focus-visible:ring-burgundy-500 active:bg-burgundy-100",
      ghost:
        "text-burgundy-600 hover:bg-burgundy-50 focus-visible:ring-burgundy-500 active:bg-burgundy-100",
      destructive:
        "bg-error-500 text-white hover:bg-error-600 focus-visible:ring-error-500 active:bg-error-700 shadow-sm",
      champagne:
        "bg-champagne-500 text-charcoal-900 hover:bg-champagne-600 focus-visible:ring-champagne-500 active:bg-champagne-700 shadow-sm",
    };

    const sizes = {
      sm: "px-3 py-1.5 text-sm gap-1.5 rounded-lg",
      md: "px-4 py-2 text-base gap-2 rounded-xl",
      lg: "px-6 py-3 text-lg gap-2 rounded-xl",
      xl: "px-8 py-4 text-xl gap-3 rounded-2xl",
    };

    const width = fullWidth ? "w-full" : "";

    const Comp = asChild ? Slot : "button";

    // When using asChild, we should not render icon/loading - just pass props to child
    if (asChild) {
      return (
        <Comp
          ref={ref}
          className={cn(baseStyles, variants[variant], sizes[size], width, className)}
          disabled={disabled || loading}
          aria-busy={loading}
          {...props}
        >
          {children}
        </Comp>
      );
    }

    return (
      <Comp
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], width, className)}
        disabled={disabled || loading}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : icon && iconPosition === "left" ? (
          <span className="flex-shrink-0" aria-hidden="true">{icon}</span>
        ) : null}
        {children}
        {icon && iconPosition === "right" && !loading && (
          <span className="flex-shrink-0" aria-hidden="true">{icon}</span>
        )}
      </Comp>
    );
  }
);

Button.displayName = "Button";

export { Button };