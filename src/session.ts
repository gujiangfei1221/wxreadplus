import { AI_WEBVIEW_LABEL } from "./constants";

export interface PanelSession {
  panelVisible: boolean;
  aiCreated: boolean;
  aiInstanceToken: string | null;
}

export function createPanelSession(): PanelSession {
  return {
    panelVisible: false,
    aiCreated: false,
    aiInstanceToken: null,
  };
}

export function togglePanelSession(session: PanelSession): PanelSession {
  if (!session.aiCreated) {
    return {
      panelVisible: true,
      aiCreated: true,
      aiInstanceToken: AI_WEBVIEW_LABEL,
    };
  }

  return {
    ...session,
    panelVisible: !session.panelVisible,
  };
}
