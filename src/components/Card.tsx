// Shared card — the app's main surface (.card in globals.css).
import type { ReactNode } from "react";

type CardProps = {
  title?: string;
  tone?: "blue" | "teal";
  children: ReactNode;
};

export default function Card({ title, tone = "blue", children }: CardProps) {
  return (
    <section className="card">
      {title ? <h2 className={`card-title${tone === "teal" ? " teal" : ""}`}>{title}</h2> : null}
      {children}
    </section>
  );
}
