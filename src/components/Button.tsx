// Shared button — variants map to the design-system classes in globals.css.
// primary = Blue fill, teal = Teal fill, ghost = transparent + border,
// amber = Amber fill (dark text), danger = red fill. All are 48px tall.
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "teal" | "ghost" | "amber" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "md" | "sm";
  block?: boolean;
  children: ReactNode;
};

const VARIANT_CLASS: Record<Variant, string> = {
  primary: "",
  teal: "btn-teal",
  ghost: "btn-ghost",
  amber: "btn-amber",
  danger: "btn-danger",
};

export default function Button({
  variant = "primary",
  size = "md",
  block = false,
  children,
  ...rest
}: ButtonProps) {
  const cls = ["btn", VARIANT_CLASS[variant], size === "sm" ? "btn-sm" : "", block ? "btn-block" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
}
