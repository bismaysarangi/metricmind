import { useState, useRef } from "react";
import { Send, Loader } from "lucide-react";

export default function ChatInput({ onSend, loading, disabled }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);

  const handleSend = () => {
    if (!value.trim() || loading || disabled) return;
    onSend(value.trim());
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChange = (e) => {
    setValue(e.target.value);
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = Math.min(textarea.scrollHeight, 160) + "px";
    }
  };

  return (
    <div
      className={`flex items-end gap-3 p-3 rounded-xl border transition-colors ${
        disabled
          ? "border-[#21262d] bg-[#0d1117]"
          : "border-[#30363d] bg-[#161b22] focus-within:border-[#2f81f7]"
      }`}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        disabled={disabled || loading}
        placeholder={
          disabled
            ? "Upload a file to start analysing..."
            : "Ask about your data... (Enter to send, Shift+Enter for new line)"
        }
        rows={1}
        className="flex-1 bg-transparent text-sm text-[#e6edf3] placeholder-[#484f58] resize-none outline-none leading-relaxed disabled:opacity-40"
        style={{ minHeight: "24px", maxHeight: "160px" }}
      />
      <button
        onClick={handleSend}
        disabled={!value.trim() || loading || disabled}
        className="shrink-0 p-2 rounded-lg bg-[#2f81f7] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#388bfd] transition-colors"
      >
        {loading ? (
          <Loader size={16} className="animate-spin" />
        ) : (
          <Send size={16} />
        )}
      </button>
    </div>
  );
}
