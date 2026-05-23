import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { AI_WEBVIEW_LABEL } from "./constants";
import { createPanelSession, togglePanelSession } from "./session";

describe("panel session", () => {
  it("preserves the AI webview token after the first creation", () => {
    fc.assert(
      fc.property(
        fc.array(fc.constant("toggle"), { minLength: 2, maxLength: 50 }),
        (toggles) => {
        let session = createPanelSession();
        let createdToken: string | null = null;

        for (let index = 0; index < toggles.length; index += 1) {
          session = togglePanelSession(session);

          if (session.aiCreated && createdToken === null) {
            createdToken = session.aiInstanceToken;
          }

          expect(session.aiInstanceToken).toBe(createdToken);
        }

        expect(createdToken).toBe(AI_WEBVIEW_LABEL);
        expect(session.aiInstanceToken).toBe(AI_WEBVIEW_LABEL);
      },
      ),
      { numRuns: 100 },
    );
  });
});
