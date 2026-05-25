import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useMemo, useState } from "preact/hooks";
import { AIButton } from "./components/AIButton";
import { AIPanel } from "./components/AIPanel";
import { ReadingView } from "./components/ReadingView";
import { deriveLayoutFrames } from "./layout";
import { saveReadingUrl } from "./reading-preferences";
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
  adjustReadingZoom,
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

    // Also listen to orientation changes explicitly. On some devices the
    // resize event from `window` fires before the layout has settled; the
    // orientationchange / matchMedia events give us a second chance to sync.
    const orientationMedia = window.matchMedia?.("(orientation: portrait)");
    const onOrientationMedia = () => updateViewport();
    orientationMedia?.addEventListener?.("change", onOrientationMedia);
    window.addEventListener("orientationchange", updateViewport);

    // Schedule a few delayed re-syncs after a resize/rotation to capture the
    // final dimensions once the OS finishes its animation.
    const debouncedRefresh = () => {
      window.setTimeout(updateViewport, 120);
      window.setTimeout(updateViewport, 360);
    };
    window.addEventListener("resize", debouncedRefresh);
    window.addEventListener("orientationchange", debouncedRefresh);

    // Tauri-side window resize event. This fires on logical resizes coming
    // from the OS (e.g. Surface tablet mode rotation) even when the inner
    // HTML viewport hasn't fully updated yet.
    let unlistenResized: (() => void) | undefined;
    let disposed = false;
    if (windowHandle) {
      void windowHandle
        .onResized(() => {
          updateViewport();
          debouncedRefresh();
        })
        .then((unlisten) => {
          if (disposed) {
            unlisten();
          } else {
            unlistenResized = unlisten;
          }
        })
        .catch(() => undefined);
    }

    return () => {
      disposed = true;
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("resize", debouncedRefresh);
      window.removeEventListener("orientationchange", updateViewport);
      window.removeEventListener("orientationchange", debouncedRefresh);
      orientationMedia?.removeEventListener?.("change", onOrientationMedia);
      unlistenResized?.();
    };
  }, [windowHandle]);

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
    let unlistenZoom: (() => void) | undefined;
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

      unlistenZoom = await listen<string>("zoom-reading", (event) => {
        const direction = event.payload === "out" ? "out" : "in";
        void adjustReadingZoom(direction);
      });

      if (disposed) {
        unlistenToggle?.();
        unlistenRetry?.();
        unlistenZoom?.();
      }
    })();

    return () => {
      disposed = true;
      unlistenToggle?.();
      unlistenRetry?.();
      unlistenZoom?.();
    };
  }, [windowHandle]);

  useEffect(() => {
    if (!windowHandle) {
      return undefined;
    }

    const saveCurrentReadingUrl = () => {
      void invoke<string | null>("current_reading_url")
        .then((url) => {
          if (url) {
            saveReadingUrl(url);
          }
        })
        .catch(() => undefined);
    };

    saveCurrentReadingUrl();
    const timer = window.setInterval(saveCurrentReadingUrl, 2_000);

    return () => {
      window.clearInterval(timer);
      saveCurrentReadingUrl();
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
        widthPercent={layout.ratios.reading}
        loadingState={readingLoadState.value}
        errorMessage={readingErrorMessage.value}
        onRetry={retryReading}
      />
      <AIPanel
        visible={panelVisible.value}
        widthPercent={layout.ratios.panel}
        loadingState={aiLoadState.value}
        errorMessage={aiErrorMessage.value}
        onRetry={retryAiPanel}
      />
      <AIButton active={panelVisible.value} onClick={toggleAiPanel} />
    </main>
  );
}

export default App;
