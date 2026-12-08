"use client";

import * as React from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { cn } from "@/lib/utils/cn";

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root
    ref={ref}
    className={cn("grid gap-2", className)}
    {...props}
  />
));
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex items-center space-x-3",
        "focus-visible:outline-none",
        className
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        className={cn(
          "peer h-4 w-4 shrink-0 rounded-full border border-border-primary",
          "bg-bg-input text-burgundy-600",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring-primary focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "data-[state=checked]:bg-burgundy-600 data-[state=checked]:border-burgundy-600",
          "data-[state=checked]:peer-after:absolute peer-after:h-2 peer-after:w-2 peer-after:rounded-full peer-after:bg-white peer-after:top-1/2 peer-after:left-1/2 peer-after:-translate-x-1/2 peer-after:-translate-y-1/2",
          "after:absolute after:h-2 after:w-2 after:rounded-full after:bg-white after:top-1/2 after:left-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:opacity-0 after:transition-opacity",
          "peer-data-[state=checked]:after:opacity-100"
        )}
      >
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-white opacity-0 peer-data-[state=checked]:opacity-100 transition-opacity" />
      </RadioGroupPrimitive.Indicator>
      <span className="text-sm text-fg-primary peer-disabled:text-fg-muted" />
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };