import React from "react";
import {
  FileSpreadsheet,
  FileText,
  Menu,
  X,
  Layers,
  Sun,
  Moon,
} from "lucide-react";

export default function ContextBar({
  selectedCsv,
  selectedPdf,
  onClearCsv,
  onClearPdf,
  onOpenSidebar,
  theme,
  onToggleTheme,
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/85 px-4 backdrop-blur-md transition-colors duration-200">
      <div className="flex items-center gap-2.5 overflow-x-auto">
        <button
          onClick={onOpenSidebar}
          className="rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="hidden items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] sm:flex">
          <Layers className="h-3.5 w-3.5" />
          <span>Context</span>
        </div>

        {/* Dataset Pill */}
        {selectedCsv ? (
          <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-600 dark:text-emerald-400">
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[160px] truncate font-medium">
              {selectedCsv}
            </span>
            <button
              onClick={onClearCsv}
              className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-emerald-500/20"
              title="Deselect dataset"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
            No dataset
          </span>
        )}

        {/* PDF Report Pill */}
        {selectedPdf ? (
          <div className="flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-600 dark:text-amber-400">
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[160px] truncate font-medium">
              {selectedPdf}
            </span>
            <button
              onClick={onClearPdf}
              className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-amber-500/20"
              title="Deselect report"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs text-[var(--text-muted)]">
            No report
          </span>
        )}
      </div>

      {/* Theme Toggle */}
      <button
        onClick={onToggleTheme}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-2xs transition-all duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        aria-label="Toggle theme"
      >
        {theme === "dark" ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </button>
    </header>
  );
}
