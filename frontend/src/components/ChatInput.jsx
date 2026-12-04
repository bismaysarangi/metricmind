import React, { useState, useRef, useEffect } from "react";
import { ArrowUp, Loader2 } from "lucide-react";

const MAX_CHARS = 1000;

export default function ChatInput({ onSend, isLoading, disabled }) {
  const [input, setInput] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    }
  }, [input]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading || disabled || trimmed.length > MAX_CHARS) return;
    onSend(trimmed);
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const isOverLimit = input.length > MAX_CHARS;
  const canSend =
    input.trim().length > 0 && !isLoading && !disabled && !isOverLimit;

  return (
    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-app)]/90 px-4 py-3 backdrop-blur-md transition-colors duration-200">
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-3xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-sm transition-all duration-150 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)]"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question about your dataset or PDF report..."
          disabled={isLoading}
          className="w-full resize-none bg-transparent px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none disabled:opacity-60"
        />

        <div className="mt-1.5 flex items-center justify-between px-2">
          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
            <span>
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px]">
                Enter
              </kbd>{" "}
              to send ·{" "}
              <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px]">
                Shift+Enter
              </kbd>{" "}
              new line
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`font-mono text-[11px] ${
                isOverLimit ? "text-rose-500" : "text-[var(--text-muted)]"
              }`}
            >
              {input.length}/{MAX_CHARS}
            </span>
            <button
              type="submit"
              disabled={!canSend}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white transition-all duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-muted)]"
              aria-label="Send message"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
