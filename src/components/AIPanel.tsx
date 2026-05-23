import type { WebviewLoadState } from "../types";
import { ErrorState } from "./ErrorState";
import { LoadingState } from "./LoadingState";

export interface AIPanelProps {
  visible: boolean;
  loadingState: WebviewLoadState;
  errorMessage: string | null;
  onRetry: () => void;
}

export function AIPanel({
  visible,
  loadingState,
  errorMessage,
  onRetry,
}: AIPanelProps) {
  const showLoading = visible && (loadingState === "loading" || loadingState === "idle");
  const showError = visible && loadingState === "error";

  return (
    <aside
      class={`ai-panel${visible ? " ai-panel--open" : " ai-panel--closed"}`}
      aria-hidden={!visible}
      data-state={loadingState}
      data-testid="ai-panel"
    >
      <div class="ai-panel__frame" aria-hidden="true" />

      {showLoading ? (
        <div class="ai-panel__overlay">
          <LoadingState label="豆包正在加载" />
        </div>
      ) : null}

      {showError ? (
        <div class="ai-panel__overlay">
          <ErrorState message={errorMessage ?? "豆包加载失败"} onRetry={onRetry} />
        </div>
      ) : null}
    </aside>
  );
}
