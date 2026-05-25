import {
  BUTTON_GROUP_GAP_PX,
  BUTTON_GROUP_HEIGHT_PX,
  BUTTON_MARGIN_PX,
  BUTTON_SIZE_PX,
  PANEL_WIDTH_LANDSCAPE_PERCENT,
  PANEL_WIDTH_PORTRAIT_PERCENT,
  PORTRAIT_ASPECT_RATIO,
} from "./constants";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PaneRatios {
  reading: number;
  panel: number;
}

export interface AppLayout {
  ratios: PaneRatios;
  reading: Rect;
  panel: Rect;
  button: Rect;
}

export function getPanelWidthPercent(
  windowWidth: number,
  windowHeight: number,
): number {
  if (windowHeight <= 0) {
    return PANEL_WIDTH_LANDSCAPE_PERCENT;
  }
  // Portrait when the viewport is taller than wide (or square-ish).
  return windowWidth / windowHeight < PORTRAIT_ASPECT_RATIO
    ? PANEL_WIDTH_PORTRAIT_PERCENT
    : PANEL_WIDTH_LANDSCAPE_PERCENT;
}

export function getPaneRatios(
  panelVisible: boolean,
  windowWidth = 0,
  windowHeight = 0,
): PaneRatios {
  if (!panelVisible) {
    return { reading: 100, panel: 0 };
  }
  const panel = getPanelWidthPercent(windowWidth, windowHeight);
  return { reading: 100 - panel, panel };
}

export function deriveLayoutFrames(
  windowWidth: number,
  windowHeight: number,
  panelVisible: boolean,
): AppLayout {
  const ratios = getPaneRatios(panelVisible, windowWidth, windowHeight);
  const panelWidth = panelVisible
    ? Math.round((windowWidth * ratios.panel) / 100)
    : 0;
  const readingWidth = Math.max(0, windowWidth - panelWidth);
  const buttonWidth = BUTTON_SIZE_PX;
  const buttonHeight = BUTTON_GROUP_HEIGHT_PX;
  const buttonX = Math.max(
    BUTTON_MARGIN_PX,
    windowWidth - buttonWidth - BUTTON_MARGIN_PX,
  );
  const buttonCenterY = Math.round(windowHeight * 0.42);
  const buttonY = Math.min(
    Math.max(BUTTON_MARGIN_PX, buttonCenterY - Math.round(buttonHeight / 2)),
    Math.max(BUTTON_MARGIN_PX, windowHeight - buttonHeight - BUTTON_MARGIN_PX),
  );

  return {
    ratios,
    reading: {
      x: 0,
      y: 0,
      width: readingWidth,
      height: Math.max(0, windowHeight),
    },
    panel: {
      x: readingWidth,
      y: 0,
      width: panelWidth,
      height: Math.max(0, windowHeight),
    },
    button: {
      x: buttonX,
      y: buttonY,
      width: buttonWidth,
      height: buttonHeight,
    },
  };
}

// Re-export so other modules can reference button group constants if needed.
export { BUTTON_GROUP_GAP_PX, BUTTON_GROUP_HEIGHT_PX };
