export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function isMacLikePlatform(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }

  const platform = `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`;
  return /mac|iphone|ipad|ios/i.test(platform);
}

export function makeDataStoreIdentifier(seed: string): number[] {
  const bytes = new TextEncoder().encode(seed);
  const identifier = new Array<number>(16).fill(0);

  for (let index = 0; index < Math.min(bytes.length, identifier.length); index += 1) {
    identifier[index] = bytes[index];
  }

  return identifier;
}
