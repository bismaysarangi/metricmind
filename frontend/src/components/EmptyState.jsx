import React from "react";
import {
  BarChart3,
  FileSearch,
  GitCompare,
  TrendingUp,
  BarChart2,
} from "lucide-react";

const STARTER_PROMPTS = [
  {
    icon: TrendingUp,
    title: "Revenue & Growth Drivers",
    prompt:
      "Summarize total revenue, top-performing segments, and explain the key growth drivers mentioned in the report.",
  },
  {
    icon: GitCompare,
    title: "Cross-Check Targets vs Actuals",
    prompt:
      "Compare the actual profit margins in the dataset against the strategic targets and risks outlined in the PDF.",
  },
  {
    icon: BarChart3,
    title: "Regional Breakdown & Anomalies",
    prompt:
      "Calculate revenue and cost by region, and highlight any outliers or unexpected drops.",
  },
  {
    icon: FileSearch,
    title: "Executive Summary & Risks",
    prompt:
      "What are the top 3 operational risks in the business report, and how do the numbers reflect them?",
  },
];

export default function EmptyState({ onSelectPrompt, hasFiles }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-14 text-center">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
        <BarChart2 className="h-6 w-6 text-[var(--accent)]" />
      </div>

      <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
        Ask anything about your business data
      </h1>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
        MetricMind combines{" "}
        <span className="font-medium text-[var(--text-primary)]">
          Pandas calculations
        </span>{" "}
        on your CSV/Excel sheets with{" "}
        <span className="font-medium text-[var(--text-primary)]">
          RAG-retrieved evidence
        </span>{" "}
        from your PDF reports.
      </p>

      {!hasFiles && (
        <div className="mt-5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-medium text-[var(--accent)]">
          Upload a CSV/XLSX dataset or PDF report in the sidebar to get started.
        </div>
      )}

      <div className="mt-8 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
        {STARTER_PROMPTS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xs transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Icon className="h-4 w-4 text-[var(--accent)] transition-transform duration-150 group-hover:scale-110" />
                {item.title}
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.prompt}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
