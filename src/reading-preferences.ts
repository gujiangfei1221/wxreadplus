import {
  READING_URL,
  READING_ZOOM_DEFAULT,
  READING_ZOOM_MAX,
  READING_ZOOM_MIN,
} from "./constants";

const READING_URL_STORAGE_KEY = "wxread-plus:reading-url";
const READING_ZOOM_STORAGE_KEY = "wxread-plus:reading-zoom";

function storage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage ?? null;
}

export function clampReadingZoom(value: number): number {
  if (Number.isNaN(value)) {
    return READING_ZOOM_DEFAULT;
  }
  if (value < READING_ZOOM_MIN) {
    return READING_ZOOM_MIN;
  }
  if (value > READING_ZOOM_MAX) {
    return READING_ZOOM_MAX;
  }
  return Math.round(value * 100) / 100;
}

export function isValidReadingUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.origin === READING_URL.slice(0, -1);
  } catch {
    return false;
  }
}

export function getSavedReadingUrl(): string {
  const value = storage()?.getItem(READING_URL_STORAGE_KEY);
  return value && isValidReadingUrl(value) ? value : READING_URL;
}

export function saveReadingUrl(value: string) {
  if (!isValidReadingUrl(value)) {
    return;
  }

  storage()?.setItem(READING_URL_STORAGE_KEY, value);
}

export function getSavedReadingZoom(): number {
  const value = storage()?.getItem(READING_ZOOM_STORAGE_KEY);
  if (value === null || value === undefined) {
    return READING_ZOOM_DEFAULT;
  }

  return clampReadingZoom(Number(value));
}

export function saveReadingZoom(value: number) {
  storage()?.setItem(
    READING_ZOOM_STORAGE_KEY,
    String(clampReadingZoom(value)),
  );
}
