"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface EpisodeCheckButtonProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/** A round check that fills in when the episode (or season) is watched. */
export function EpisodeCheckButton({ checked, label, onToggle, disabled, size = "md", className }: EpisodeCheckButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
      className={cn(
        "group/check relative flex shrink-0 items-center justify-center rounded-full border-2 outline-none transition-[transform,background-color,border-color,color,box-shadow] duration-200",
        "focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40",
        size === "md" ? "size-9" : "size-7",
        checked
          ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_4px] shadow-primary/15"
          : "border-muted-foreground/40 bg-background/60 text-transparent backdrop-blur-sm hover:border-primary hover:text-primary/70",
        className,
      )}
    >
      <Check
        strokeWidth={3}
        className={cn(
          "transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] motion-reduce:transition-none",
          size === "md" ? "size-4" : "size-3.5",
          checked ? "scale-100" : "scale-75 group-hover/check:scale-90",
        )}
      />
    </button>
  );
}
