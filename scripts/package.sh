#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_NAME="wxread-plus"
RELEASE_DIR="$ROOT_DIR/release"
TARGET_DIR="$ROOT_DIR/src-tauri/target/release"

cd "$ROOT_DIR"

echo "==> Checking dependencies"
pnpm install --frozen-lockfile

echo "==> Running tests"
pnpm test

echo "==> Building frontend"
pnpm build

echo "==> Building Tauri app"
pnpm tauri build --bundles app --no-sign --ci

echo "==> Preparing release directory"
rm -rf "$RELEASE_DIR"
mkdir -p "$RELEASE_DIR"

case "$(uname -s)" in
  Darwin)
    APP_PATH="$TARGET_DIR/bundle/macos/$APP_NAME.app"
    if [ ! -d "$APP_PATH" ]; then
      echo "Expected app bundle not found: $APP_PATH" >&2
      exit 1
    fi
    ditto "$APP_PATH" "$RELEASE_DIR/$APP_NAME.app"
    echo "Packaged app: $RELEASE_DIR/$APP_NAME.app"
    ;;
  *)
    BIN_PATH="$TARGET_DIR/$APP_NAME"
    if [ ! -f "$BIN_PATH" ]; then
      echo "Expected binary not found: $BIN_PATH" >&2
      exit 1
    fi
    cp "$BIN_PATH" "$RELEASE_DIR/$APP_NAME"
    echo "Packaged binary: $RELEASE_DIR/$APP_NAME"
    ;;
esac
