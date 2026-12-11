import { lastApiError } from "@/src/lib/api";
// Shown when a load fails — so a broken server never looks like "no data".
export default function ErrorNotice({ what, onRetry }: { what: string; onRetry?: () => void }) {
  return (
    <div className="notice notice-error" role="alert">
      <div>
        <strong>Could not load {what}.</strong>
        <p className="notice-text">The server did not answer correctly. Your data is not lost — try again in a moment.</p>
        {lastApiError ? <p className="notice-text"><small>{lastApiError}</small></p> : null}
      </div>
      {onRetry ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>Try again</button>
      ) : null}
    </div>
  );
}
