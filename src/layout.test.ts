import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { deriveLayoutFrames, getPaneRatios } from "./layout";

describe("layout", () => {
  it("keeps pane ratios and pixel bounds stable", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 800, max: 3840 }),
        fc.integer({ min: 600, max: 2160 }),
        fc.boolean(),
        (width, height, panelVisible) => {
          const layout = deriveLayoutFrames(width, height, panelVisible);
          const ratios = getPaneRatios(panelVisible);

          expect(ratios.reading + ratios.panel).toBe(100);
          expect(layout.reading.width + layout.panel.width).toBe(width);
          expect(layout.reading.height).toBe(height);
          expect(layout.panel.height).toBe(height);
          expect(layout.button.width).toBeLessThanOrEqual(48);
          expect(layout.button.x).toBeGreaterThanOrEqual(0);
          expect(layout.button.y).toBeGreaterThanOrEqual(0);
          expect(layout.button.x + layout.button.width).toBeLessThanOrEqual(width);
          expect(layout.button.y + layout.button.height).toBeLessThanOrEqual(height);

          if (panelVisible) {
            expect(ratios.reading).toBe(65);
            expect(ratios.panel).toBe(35);
            expect(layout.panel.width).toBeGreaterThan(0);
          } else {
            expect(ratios.reading).toBe(100);
            expect(ratios.panel).toBe(0);
            expect(layout.panel.width).toBe(0);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
