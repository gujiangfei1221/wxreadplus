import { CircleAlert, RefreshCw } from "lucide-preact";

export interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = "重试",
}: ErrorStateProps) {
  return (
    <div class="status-block status-block--error" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <p class="status-block__message">{message}</p>
      <button
        type="button"
        class="status-block__action"
        onClick={onRetry}
        title={retryLabel}
      >
        <RefreshCw size={14} aria-hidden="true" />
        <span>{retryLabel}</span>
      </button>
    </div>
  );
}
