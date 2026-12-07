// Shared labelled input — always renders a <label> wired to the input id
// (WCAG 2.2 AA: every form field has a visible label). Pass `label` as the
// same wording the old pages used as placeholder text.
import { useId, type InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export default function Input({ label, id, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="field">
      <label className="label" htmlFor={inputId}>
        {label}
      </label>
      <input id={inputId} className="input" {...rest} />
    </div>
  );
}
