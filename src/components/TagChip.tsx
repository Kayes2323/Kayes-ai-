// Shared tag chip — a filter button (e.g. video tags). 48px tall, and
// aria-pressed tells assistive tech whether the tag is active.
import type { ButtonHTMLAttributes, ReactNode } from "react";

type TagChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  children: ReactNode;
};

export default function TagChip({ active = false, children, ...rest }: TagChipProps) {
  return (
    <button type="button" className={`chip${active ? " active" : ""}`} aria-pressed={active} {...rest}>
      {children}
    </button>
  );
}
