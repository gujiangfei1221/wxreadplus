import { computed, signal } from "@preact/signals";
import { READING_ZOOM_DEFAULT } from "./constants";
import type { WebviewLoadState } from "./types";

export const panelVisible = signal(false);
export const aiCreated = signal(false);
export const aiInstanceToken = signal<string | null>(null);
export const aiLoadState = signal<WebviewLoadState>("idle");
export const aiErrorMessage = signal<string | null>(null);
export const readingLoadState = signal<WebviewLoadState>("loading");
export const readingErrorMessage = signal<string | null>(null);
export const readingZoom = signal<number>(READING_ZOOM_DEFAULT);

export const readingFullWidth = computed(() => !panelVisible.value);
