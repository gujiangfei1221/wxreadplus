import { render, screen } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { ReadingView } from "./ReadingView";

describe("ReadingView", () => {
  it("shows the full-width shell while loading", () => {
    render(
      <ReadingView
        fullWidth={true}
        loadingState="loading"
        errorMessage={null}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByRole("status").textContent).toContain("微信读书正在加载");
    expect(screen.getByTestId("reading-view").className).toContain(
      "reading-view--full",
    );
  });

  it("renders the error state when loading fails", () => {
    render(
      <ReadingView
        fullWidth={false}
        loadingState="error"
        errorMessage="微信读书加载失败，请检查网络后重试。"
        onRetry={vi.fn()}
      />,
    );

    expect(
      screen.getByText("微信读书加载失败，请检查网络后重试。").textContent,
    ).toBe("微信读书加载失败，请检查网络后重试。");
    expect(screen.getByRole("button", { name: "重试" })).toBeTruthy();
  });
});
