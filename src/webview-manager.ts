import { Webview } from "@tauri-apps/api/webview";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import type { Window } from "@tauri-apps/api/window";
import {
  AI_BUTTON_URL,
  AI_BUTTON_WEBVIEW_LABEL,
  AI_FIRST_LOAD_TIMEOUT_MS,
  AI_URL,
  AI_WEBVIEW_LABEL,
  READING_LOAD_TIMEOUT_MS,
  READING_URL,
  READING_WEBVIEW_LABEL,
  READING_ZOOM_DEFAULT,
  READING_ZOOM_MAX,
  READING_ZOOM_MIN,
  READING_ZOOM_STEP,
} from "./constants";
import { isMacLikePlatform, makeDataStoreIdentifier } from "./runtime";
import {
  aiCreated,
  aiErrorMessage,
  aiInstanceToken,
  aiLoadState,
  readingErrorMessage,
  readingLoadState,
  readingZoom,
} from "./state";
import type { Rect } from "./layout";

let readingWebview: Webview | null = null;
let aiWebview: Webview | null = null;
let aiButtonWindow: WebviewWindow | null = null;
let readingLoadTimer: number | null = null;
let aiLoadTimer: number | null = null;

function clearTimer(timer: number | null) {
  if (timer !== null) {
    window.clearTimeout(timer);
  }
}

function resetReadingTimer() {
  clearTimer(readingLoadTimer);
  readingLoadTimer = null;
}

function resetAiTimer() {
  clearTimer(aiLoadTimer);
  aiLoadTimer = null;
}

function webviewOptions(kind: "reading" | "ai", bounds: Rect) {
  const common = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    focus: true,
  };

  if (isMacLikePlatform()) {
    return {
      ...common,
      dataStoreIdentifier: makeDataStoreIdentifier(`wxread-plus-${kind}`),
    };
  }

  return {
    ...common,
    dataDirectory: kind,
  };
}

async function applyBounds(webview: Webview, bounds: Rect) {
  try {
    await webview.setPosition({ x: bounds.x, y: bounds.y } as never);
    await webview.setSize({ width: bounds.width, height: bounds.height } as never);
  } catch {
    // Bounds updates can race with reload/close during startup or retry.
  }
}

function markReadingReady() {
  readingLoadState.value = "ready";
  readingErrorMessage.value = null;
  // Re-apply zoom level after the webview becomes ready (also covers reload).
  void applyReadingZoom(readingZoom.value).catch(() => undefined);
}

function markReadingFailure(message: string) {
  readingLoadState.value = "error";
  readingErrorMessage.value = message;
}

function markAiReady() {
  aiCreated.value = true;
  aiInstanceToken.value = AI_WEBVIEW_LABEL;
  aiLoadState.value = "ready";
  aiErrorMessage.value = null;
}

function markAiFailure(message: string) {
  aiCreated.value = false;
  aiInstanceToken.value = null;
  aiLoadState.value = "error";
  aiErrorMessage.value = message;
}

function describeCreateError(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

async function closeReadingWebview() {
  if (readingWebview) {
    await readingWebview.close().catch(() => undefined);
    readingWebview = null;
  }
  resetReadingTimer();
}

async function closeAiWebview() {
  if (aiWebview) {
    await aiWebview.close().catch(() => undefined);
    aiWebview = null;
  }
  resetAiTimer();
}

async function closeAiButtonWebview() {
  if (aiButtonWindow) {
    await aiButtonWindow.close().catch(() => undefined);
    aiButtonWindow = null;
  }
}

function registerReadingLifecycle(webview: Webview) {
  resetReadingTimer();
  readingLoadTimer = window.setTimeout(() => {
    markReadingFailure("微信读书加载超时，请检查网络后重试。");
    void closeReadingWebview();
  }, READING_LOAD_TIMEOUT_MS);

  void webview.once("tauri://created", () => {
    resetReadingTimer();
    markReadingReady();
  });

  void webview.once("tauri://error", (event) => {
    resetReadingTimer();
    const detail = describeCreateError(event.payload);
    console.error("Failed to create Reading WebView:", detail);
    markReadingFailure(`微信读书 WebView 创建失败：${detail}`);
    void closeReadingWebview();
  });
}

function registerAiLifecycle(webview: Webview) {
  resetAiTimer();
  aiLoadTimer = window.setTimeout(() => {
    markAiFailure("豆包加载超时，请稍后重试。");
    void closeAiWebview();
  }, AI_FIRST_LOAD_TIMEOUT_MS);

  void webview.once("tauri://created", () => {
    resetAiTimer();
    markAiReady();
  });

  void webview.once("tauri://error", (event) => {
    resetAiTimer();
    const detail = describeCreateError(event.payload);
    console.error("Failed to create AI WebView:", detail);
    markAiFailure(`豆包 WebView 创建失败：${detail}`);
    void closeAiWebview();
  });
}

export async function syncReadingWebview(windowHandle: Window, bounds: Rect) {
  if (readingLoadState.value === "error") {
    return;
  }

  if (readingWebview) {
    await applyBounds(readingWebview, bounds);
    return;
  }

  readingLoadState.value = "loading";
  readingErrorMessage.value = null;
  readingWebview = new Webview(windowHandle, READING_WEBVIEW_LABEL, {
    url: READING_URL,
    ...webviewOptions("reading", bounds),
  });
  registerReadingLifecycle(readingWebview);
}

export async function reloadReadingWebview(
  windowHandle: Window,
  bounds: Rect,
) {
  await closeReadingWebview();
  readingLoadState.value = "loading";
  readingErrorMessage.value = null;
  await syncReadingWebview(windowHandle, bounds);
}

export async function syncAiWebview(
  windowHandle: Window,
  bounds: Rect,
  visible: boolean,
) {
  if (!visible) {
    if (aiWebview) {
      await aiWebview.hide().catch(() => undefined);
    }
    return;
  }

  if (aiLoadState.value === "error") {
    return;
  }

  if (aiWebview) {
    await aiWebview.show().catch(() => undefined);
    await applyBounds(aiWebview, bounds);
    return;
  }

  aiLoadState.value = "loading";
  aiErrorMessage.value = null;
  aiWebview = new Webview(windowHandle, AI_WEBVIEW_LABEL, {
    url: AI_URL,
    ...webviewOptions("ai", bounds),
  });
  registerAiLifecycle(aiWebview);
}

export async function syncAiButtonWebview(windowHandle: Window, bounds: Rect) {
  if (aiButtonWindow) {
    await aiButtonWindow.show().catch(() => undefined);
    await aiButtonWindow.setPosition({ x: bounds.x, y: bounds.y } as never);
    await aiButtonWindow.setSize({
      width: bounds.width,
      height: bounds.height,
    } as never);
    await aiButtonWindow.setAlwaysOnTop(true).catch(() => undefined);
    return;
  }

  aiButtonWindow = new WebviewWindow(AI_BUTTON_WEBVIEW_LABEL, {
    url: AI_BUTTON_URL,
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    visible: true,
    focus: false,
    focusable: false,
    decorations: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    shadow: false,
    parent: windowHandle,
  });

  void aiButtonWindow.once("tauri://error", (event) => {
    const detail = describeCreateError(event.payload);
    console.error("Failed to create AI button window:", detail);
    void closeAiButtonWebview();
  });

  void aiButtonWindow.once("tauri://created", () => {
    void aiButtonWindow?.setAlwaysOnTop(true).catch(() => undefined);
  });
}

export async function reloadAiWebview(windowHandle: Window, bounds: Rect) {
  await closeAiWebview();
  aiCreated.value = false;
  aiInstanceToken.value = null;
  aiLoadState.value = "loading";
  aiErrorMessage.value = null;
  aiWebview = new Webview(windowHandle, AI_WEBVIEW_LABEL, {
    url: AI_URL,
    ...webviewOptions("ai", bounds),
  });
  registerAiLifecycle(aiWebview);
}

export async function hideAiWebview() {
  if (aiWebview) {
    await aiWebview.hide();
  }
}

export async function destroyWebviews() {
  await closeAiButtonWebview();
  await closeReadingWebview();
  await closeAiWebview();
  readingLoadState.value = "loading";
  readingErrorMessage.value = null;
  aiCreated.value = false;
  aiInstanceToken.value = null;
  aiLoadState.value = "idle";
  aiErrorMessage.value = null;
}

function clampZoom(value: number): number {
  if (Number.isNaN(value)) {
    return READING_ZOOM_DEFAULT;
  }
  if (value < READING_ZOOM_MIN) {
    return READING_ZOOM_MIN;
  }
  if (value > READING_ZOOM_MAX) {
    return READING_ZOOM_MAX;
  }
  // Round to 2 decimals to keep the value tidy.
  return Math.round(value * 100) / 100;
}

async function applyReadingZoom(level: number) {
  if (!readingWebview) {
    return;
  }
  try {
    await readingWebview.setZoom(level);
  } catch (error) {
    console.error("Failed to set reading zoom:", error);
  }
}

export async function adjustReadingZoom(direction: "in" | "out") {
  const next = clampZoom(
    readingZoom.value +
      (direction === "in" ? READING_ZOOM_STEP : -READING_ZOOM_STEP),
  );
  if (next === readingZoom.value) {
    return;
  }
  readingZoom.value = next;
  await applyReadingZoom(next);
}
