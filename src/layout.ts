import {
  BUTTON_MARGIN_PX,
  BUTTON_SIZE_PX,
  PANEL_WIDTH_PERCENT,
  READING_WIDTH_PERCENT,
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

export function getPaneRatios(panelVisible: boolean): PaneRatios {
  return panelVisible
    ? { reading: READING_WIDTH_PERCENT, panel: PANEL_WIDTH_PERCENT }
    : { reading: 100, panel: 0 };
}

export function deriveLayoutFrames(
  windowWidth: number,
  windowHeight: number,
  panelVisible: boolean,
): AppLayout {
  const ratios = getPaneRatios(panelVisible);
  const panelWidth = panelVisible
    ? Math.round((windowWidth * PANEL_WIDTH_PERCENT) / 100)
    : 0;
  const readingWidth = Math.max(0, windowWidth - panelWidth);
  const buttonWidth = BUTTON_SIZE_PX;
  const buttonX = Math.max(
    BUTTON_MARGIN_PX,
    windowWidth - buttonWidth - BUTTON_MARGIN_PX,
  );
  const buttonY = Math.min(
    Math.max(BUTTON_MARGIN_PX, Math.round(windowHeight * 0.42) - buttonWidth / 2),
    Math.max(BUTTON_MARGIN_PX, windowHeight - buttonWidth - BUTTON_MARGIN_PX),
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
      height: buttonWidth,
    },
  };
}
