import { render, screen } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { AIPanel } from "./AIPanel";

describe("AIPanel", () => {
  it("tracks hidden and visible states", () => {
    const { rerender } = render(
      <AIPanel
        visible={false}
        loadingState="idle"
        errorMessage={null}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByTestId("ai-panel").getAttribute("aria-hidden")).toBe(
      "true",
    );

    rerender(
      <AIPanel
        visible={true}
        loadingState="loading"
        errorMessage={null}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByRole("status").textContent).toContain("豆包正在加载");
  });

  it("shows retry controls when the AI webview fails", () => {
    render(
      <AIPanel
        visible={true}
        loadingState="error"
        errorMessage="豆包加载失败，请稍后重试。"
        onRetry={vi.fn()}
      />,
    );

    expect(
      screen.getByText("豆包加载失败，请稍后重试。").textContent,
    ).toBe("豆包加载失败，请稍后重试。");
    expect(screen.getByRole("button", { name: "重试" })).toBeTruthy();
  });
});
