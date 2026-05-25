import { beforeEach, describe, expect, it } from "vitest";
import {
  clampReadingZoom,
  getSavedReadingUrl,
  getSavedReadingZoom,
  isValidReadingUrl,
  saveReadingUrl,
  saveReadingZoom,
} from "./reading-preferences";
import {
  READING_URL,
  READING_ZOOM_DEFAULT,
  READING_ZOOM_MAX,
  READING_ZOOM_MIN,
} from "./constants";

describe("reading preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("accepts only wxread urls", () => {
    expect(
      isValidReadingUrl("https://weread.qq.com/web/reader/23b32190718129b023bebda"),
    ).toBe(true);
    expect(isValidReadingUrl("https://example.com/web/reader/book")).toBe(false);
    expect(isValidReadingUrl("not a url")).toBe(false);
  });

  it("falls back to the default url when saved url is invalid", () => {
    saveReadingUrl("https://example.com/web/reader/book");

    expect(getSavedReadingUrl()).toBe(READING_URL);
  });

  it("saves a valid reading url", () => {
    const url = "https://weread.qq.com/web/reader/23b32190718129b023bebda";

    saveReadingUrl(url);

    expect(getSavedReadingUrl()).toBe(url);
  });

  it("clamps and restores reading zoom", () => {
    expect(clampReadingZoom(Number.NaN)).toBe(READING_ZOOM_DEFAULT);
    expect(clampReadingZoom(READING_ZOOM_MIN - 1)).toBe(READING_ZOOM_MIN);
    expect(clampReadingZoom(READING_ZOOM_MAX + 1)).toBe(READING_ZOOM_MAX);

    saveReadingZoom(1.234);

    expect(getSavedReadingZoom()).toBe(1.23);
  });
});
