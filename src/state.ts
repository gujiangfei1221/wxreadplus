import { computed, signal } from "@preact/signals";
import { getSavedReadingZoom } from "./reading-preferences";
import type { WebviewLoadState } from "./types";

export const panelVisible = signal(false);
export const aiCreated = signal(false);
export const aiInstanceToken = signal<string | null>(null);
export const aiLoadState = signal<WebviewLoadState>("idle");
export const aiErrorMessage = signal<string | null>(null);
export const readingLoadState = signal<WebviewLoadState>("loading");
export const readingErrorMessage = signal<string | null>(null);
export const readingZoom = signal<number>(getSavedReadingZoom());

export const readingFullWidth = computed(() => !panelVisible.value);
