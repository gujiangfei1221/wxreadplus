import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useMemo, useState } from "preact/hooks";
import { AIButton } from "./components/AIButton";
import { AIPanel } from "./components/AIPanel";
import { ReadingView } from "./components/ReadingView";
import { deriveLayoutFrames } from "./layout";
import { isTauriRuntime } from "./runtime";
import {
  aiErrorMessage,
  aiLoadState,
  panelVisible,
  readingErrorMessage,
  readingFullWidth,
  readingLoadState,
} from "./state";
import {
  destroyWebviews,
  reloadAiWebview,
  reloadReadingWebview,
  syncAiButtonWebview,
  syncAiWebview,
  syncReadingWebview,
} from "./webview-manager";

function App() {
  const windowHandle = useMemo(
    () => (isTauriRuntime() ? getCurrentWindow() : null),
    [],
  );
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === "undefined" ? 0 : window.innerWidth,
    height: typeof window === "undefined" ? 0 : window.innerHeight,
  }));

  useEffect(() => {
    const updateViewport = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const layout = useMemo(
    () => deriveLayoutFrames(viewport.width, viewport.height, panelVisible.value),
    [viewport.width, viewport.height, panelVisible.value],
  );

  useEffect(() => {
    if (!windowHandle) {
      return;
    }

    void syncReadingWebview(windowHandle, layout.reading);
    void syncAiWebview(windowHandle, layout.panel, panelVisible.value);
    void syncAiButtonWebview(windowHandle, layout.button);
  }, [
    windowHandle,
    layout.reading.x,
    layout.reading.y,
    layout.reading.width,
    layout.reading.height,
    layout.panel.x,
    layout.panel.y,
    layout.panel.width,
    layout.panel.height,
    layout.button.x,
    layout.button.y,
    layout.button.width,
    layout.button.height,
    panelVisible.value,
  ]);

  useEffect(() => {
    if (!windowHandle) {
      return undefined;
    }

    let unlistenToggle: (() => void) | undefined;
    let unlistenRetry: (() => void) | undefined;
    let disposed = false;

    void (async () => {
      unlistenToggle = await listen("toggle-ai-panel", () => {
        panelVisible.value = !panelVisible.value;
      });

      unlistenRetry = await listen("retry-ai-load", () => {
        const currentLayout = deriveLayoutFrames(
          window.innerWidth,
          window.innerHeight,
          panelVisible.value,
        );
        void reloadAiWebview(windowHandle, currentLayout.panel);
      });

      if (disposed) {
        unlistenToggle?.();
        unlistenRetry?.();
      }
    })();

    return () => {
      disposed = true;
      unlistenToggle?.();
      unlistenRetry?.();
    };
  }, [windowHandle]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !panelVisible.value) {
        return;
      }

      event.preventDefault();
      panelVisible.value = false;
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      void destroyWebviews();
    };
  }, []);

  const retryReading = () => {
    if (!windowHandle) {
      return;
    }

    void reloadReadingWebview(windowHandle, layout.reading);
  };

  const toggleAiPanel = () => {
    void invoke("toggle_ai_panel").catch(() => undefined);
  };

  const retryAiPanel = () => {
    void invoke("retry_ai_load").catch(() => undefined);
  };

  return (
    <main class="app-shell">
      <ReadingView
        fullWidth={readingFullWidth.value}
        loadingState={readingLoadState.value}
        errorMessage={readingErrorMessage.value}
        onRetry={retryReading}
      />
      <AIPanel
        visible={panelVisible.value}
        loadingState={aiLoadState.value}
        errorMessage={aiErrorMessage.value}
        onRetry={retryAiPanel}
      />
      <AIButton active={panelVisible.value} onClick={toggleAiPanel} />
    </main>
  );
}

export default App;
