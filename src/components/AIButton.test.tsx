import { fireEvent, render, screen } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { AIButton } from "./AIButton";

describe("AIButton", () => {
  it("exposes a compact toggle button", () => {
    const onClick = vi.fn();

    render(<AIButton active={false} onClick={onClick} />);
    const button = screen.getByRole("button", { name: "打开 AI 面板" });

    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("title")).toBe("打开 AI 面板");
  });
});
