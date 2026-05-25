export const READING_URL = "https://weread.qq.com/";
export const AI_URL = "https://www.doubao.com/";

export const READING_LOAD_TIMEOUT_MS = 30_000;
export const AI_FIRST_LOAD_TIMEOUT_MS = 10_000;
export const PANEL_TRANSITION_DURATION_MS = 200;
export const AI_RESHOW_MAX_DELAY_MS = 500;

export const PANEL_WIDTH_PERCENT = 35;
export const READING_WIDTH_PERCENT = 65;
// Wider panel ratios when the AI panel is open. Picked to match common
// reading workflows: ~70% on landscape gives the AI plenty of room while
// still keeping the reading column readable, and ~80% on portrait lets the
// AI take over most of the narrow viewport.
export const PANEL_WIDTH_LANDSCAPE_PERCENT = 70;
export const PANEL_WIDTH_PORTRAIT_PERCENT = 80;
// Below this aspect ratio the viewport is treated as portrait.
export const PORTRAIT_ASPECT_RATIO = 1;
export const BUTTON_SIZE_PX = 44;
export const BUTTON_MARGIN_PX = 16;
export const BUTTON_GROUP_GAP_PX = 6;
// 3 buttons stacked vertically + 2 gaps between them.
export const BUTTON_GROUP_HEIGHT_PX =
  BUTTON_SIZE_PX * 3 + BUTTON_GROUP_GAP_PX * 2;

export const READING_ZOOM_MIN = 0.5;
export const READING_ZOOM_MAX = 2.5;
export const READING_ZOOM_STEP = 0.1;
export const READING_ZOOM_DEFAULT = 1.0;

export const READING_WEBVIEW_LABEL = "reading-webview";
export const AI_WEBVIEW_LABEL = "ai-webview";
export const AI_BUTTON_WEBVIEW_LABEL = "ai-button-webview";
export const AI_BUTTON_URL = "/button.html";
