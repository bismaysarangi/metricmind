import React, { useState } from "react";
import {
  ArrowRight,
  Database,
  FileText,
  ShieldCheck,
  Terminal,
  Sparkles,
  Sun,
  Moon,
  CheckCircle2,
  UploadCloud,
  MessageSquare,
} from "lucide-react";

const PREVIEW_SCENARIOS = [
  {
    id: "revenue",
    label: "Revenue & Risk",
    question:
      "Compare Q4 regional revenue against the supply chain risks in the annual report.",
    pandas: `df.groupby("Region")["Revenue"].sum()\n# North America: $4.82M (+14.2%)\n# EMEA:          $2.91M (-3.8%)\n# APAC:          $1.74M (+22.1%)`,
    rag: `[Annual_Report_2026.pdf · Page 14]\n"EMEA Q4 shipments experienced a 12-day port delay in Rotterdam, impacting regional fulfillment by ~4%."`,
    answer:
      "North America led Q4 with $4.82M (+14.2% YoY), while EMEA dipped 3.8% to $2.91M—directly aligning with the 12-day Rotterdam port delay noted on Page 14 of the annual report.",
  },
  {
    id: "margins",
    label: "Margin Audit",
    question:
      "Which product line has the highest gross margin and does it meet our 65% target?",
    pandas: `df["Margin"] = (df["Revenue"] - df["COGS"]) / df["Revenue"]\n# Enterprise SaaS: 74.2% (Above Target)\n# Analytics Addon: 68.5% (Above Target)\n# Legacy Support:  41.0% (Below Target)`,
    rag: `[Board_Deck_Q4.pdf · Page 6]\n"Management set a 65% gross margin floor for all core SaaS offerings entering FY27."`,
    answer:
      "Enterprise SaaS leads at 74.2% gross margin, comfortably above the 65% board floor. Legacy Support trails at 41.0% and is the primary drag on blended margin.",
  },
];

export default function LandingPage({
  theme,
  onToggleTheme,
  onOpenAuth,
}) {
  const [activeScenario, setActiveScenario] = useState(0);
  const scenario = PREVIEW_SCENARIOS[activeScenario];

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/square logo.png"
              alt="MetricMind"
              className="h-8 w-8 rounded-lg object-contain"
            />
            <span className="text-base font-semibold tracking-tight">
              MetricMind
            </span>
          </div>

          <nav className="hidden items-center gap-7 text-xs font-medium text-[var(--text-secondary)] md:flex">
            <a
              href="#features"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              How it Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={() => onOpenAuth("signin")}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
            >
              Sign In
            </button>

            <button
              onClick={() => onOpenAuth("signup")}
              className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[var(--accent-hover)]"
            >
              Create Account
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Pandas Calculations + RAG PDF Evidence</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.12]">
            Your AI business analyst for spreadsheets and reports
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Upload your CSV or Excel datasets alongside PDF business reports.
            Ask questions in plain English and get answers grounded in Pandas
            computations and retrieved document evidence.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onOpenAuth("signup")}
              className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--accent-hover)]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => onOpenAuth("signin")}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Animated Data-Pipeline Illustration */}
        <div className="mx-auto mt-12 max-w-2xl">
          <div className="relative flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 px-5 py-5 backdrop-blur-xs sm:px-8">
            {/* Left: Inputs */}
            <div className="flex flex-col gap-2.5">
              <div className="animate-float-slow flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Database className="h-3.5 w-3.5" />
                <span>sales_q4.csv</span>
              </div>
              <div
                className="animate-float-slow flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-600 dark:text-amber-400"
                style={{ animationDelay: "1.2s" }}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>report_2026.pdf</span>
              </div>
            </div>

            {/* Animated SVG Flow Lines Left */}
            <svg
              className="hidden h-16 w-20 shrink-0 sm:block"
              viewBox="0 0 80 64"
              fill="none"
            >
              <path
                d="M0 14 C 35 14, 45 32, 80 32"
                stroke="var(--accent)"
                strokeWidth="1.75"
                className="animate-dash-flow opacity-70"
              />
              <path
                d="M0 50 C 35 50, 45 32, 80 32"
                stroke="var(--accent)"
                strokeWidth="1.75"
                className="animate-dash-flow opacity-70"
              />
            </svg>

            {/* Center: Engine */}
            <div className="flex flex-col items-center">
              <img
                src="/square logo.png"
                alt="MetricMind Engine"
                className="h-12 w-12 rounded-xl object-contain shadow-md"
              />
              <span className="mt-1.5 font-mono text-[10px] font-medium text-[var(--text-muted)]">
                Pandas + RAG
              </span>
            </div>

            {/* Animated SVG Flow Line Right */}
            <svg
              className="hidden h-16 w-20 shrink-0 sm:block"
              viewBox="0 0 80 64"
              fill="none"
            >
              <path
                d="M0 32 L 80 32"
                stroke="var(--accent)"
                strokeWidth="1.75"
                className="animate-dash-flow opacity-70"
              />
            </svg>

            {/* Right: Verified Output */}
            <div className="animate-float-slow rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-left">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verified Insight</span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                +14.2% YoY · p.14
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Interactive Product Preview */}
        <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-lg sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Interactive Preview</span>
            </div>
            <div className="flex gap-1.5">
              {PREVIEW_SCENARIOS.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => setActiveScenario(idx)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                    activeScenario === idx
                      ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-medium text-[var(--text-primary)]">
              {scenario.question}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Pandas Calculation</span>
                </div>
                <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                  {scenario.pandas}
                </pre>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <FileText className="h-3.5 w-3.5" />
                  <span>RAG PDF Evidence</span>
                </div>
                <p className="font-mono text-xs leading-relaxed text-[var(--text-secondary)]">
                  {scenario.rag}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
              <span className="mr-2 font-semibold text-[var(--accent)]">
                Synthesis:
              </span>
              {scenario.answer}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">
              Built for accuracy and speed
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Calculations run in Pandas before the LLM summarizes, keeping
              answers grounded in your data.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <Database className="mb-3 h-5 w-5 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold">Pandas-First Calculations</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Aggregations, margins, and anomaly detection are computed in
                Pandas on your CSV and Excel files.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <FileText className="mb-3 h-5 w-5 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold">Cited PDF Evidence</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Automatic vector indexing retrieves relevant executive
                commentary with source provenance.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <ShieldCheck className="mb-3 h-5 w-5 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold">Isolated Workspaces</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                JWT-authenticated accounts keep your uploaded datasets and
                reports private to your workspace.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="mb-10 text-center text-2xl font-semibold tracking-tight">
            How it works
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: UploadCloud,
                step: "01",
                title: "Upload Data & Reports",
                desc: "Drop in your CSV/XLSX spreadsheets and PDF business reports.",
              },
              {
                icon: MessageSquare,
                step: "02",
                title: "Ask in Plain English",
                desc: "Query trends, margins, or risks without writing SQL or Python.",
              },
              {
                icon: CheckCircle2,
                step: "03",
                title: "Verify Every Claim",
                desc: "Inspect the underlying Pandas metrics and retrieved PDF chunks alongside every answer.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <Icon className="h-5 w-5 text-[var(--accent)]" />
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-6 text-center text-xs text-[var(--text-muted)]">
        MetricMind · AI Business Analyst · Built by{" "}
        <a
          href="https://github.com/bismaysarangi"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[var(--text-secondary)] underline decoration-[var(--border-strong)] underline-offset-2 transition-colors hover:text-[var(--text-primary)]"
        >
          @bismaysarangi
        </a>
      </footer>
    </div>
  );
}
