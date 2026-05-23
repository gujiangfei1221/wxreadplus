import { LoaderCircle } from "lucide-preact";

export interface LoadingStateProps {
  label: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div class="status-block status-block--loading" role="status" aria-live="polite">
      <LoaderCircle size={18} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
