import type { WebviewLoadState } from "../types";
import { ErrorState } from "./ErrorState";
import { LoadingState } from "./LoadingState";

export interface ReadingViewProps {
  fullWidth: boolean;
  loadingState: WebviewLoadState;
  errorMessage: string | null;
  onRetry: () => void;
}

export function ReadingView({
  fullWidth,
  loadingState,
  errorMessage,
  onRetry,
}: ReadingViewProps) {
  const showLoading = loadingState === "loading" || loadingState === "idle";
  const showError = loadingState === "error";

  return (
    <section
      class={`reading-view${fullWidth ? " reading-view--full" : " reading-view--split"}`}
      data-state={loadingState}
      data-testid="reading-view"
    >
      <div class="reading-view__frame" aria-hidden="true" />

      {showLoading ? (
        <div class="reading-view__overlay">
          <LoadingState label="微信读书正在加载" />
        </div>
      ) : null}

      {showError ? (
        <div class="reading-view__overlay">
          <ErrorState
            message={errorMessage ?? "微信读书加载失败"}
            onRetry={onRetry}
          />
        </div>
      ) : null}
    </section>
  );
}
