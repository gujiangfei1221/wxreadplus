import { Sparkles } from "lucide-preact";

export interface AIButtonProps {
  active: boolean;
  onClick: () => void;
}

export function AIButton({ active, onClick }: AIButtonProps) {
  const label = active ? "关闭 AI 面板" : "打开 AI 面板";

  return (
    <button
      type="button"
      class={`ai-button${active ? " is-active" : ""}`}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      title={label}
    >
      <Sparkles size={18} aria-hidden="true" />
    </button>
  );
}
